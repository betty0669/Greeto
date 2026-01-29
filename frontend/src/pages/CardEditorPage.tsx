import { useState, useEffect } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../store/authStore'
import api from '../utils/api'
import toast from 'react-hot-toast'

type Template = {
  id: number
  name: string
  category: string
  type: 'image' | 'video'
  thumbnailUrl?: string | null
  templateData?: string
}

export default function CardEditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user } = useAuthStore()
  const queryClient = useQueryClient()

  const [title, setTitle] = useState('')
  const [type, setType] = useState<'image' | 'video'>('image')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string>('')
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState('')

  const templateId = searchParams.get('templateId')

  const { data: cardData } = useQuery({
    queryKey: ['card', id],
    queryFn: async () => {
      const response = await api.get(`/cards/${id}`)
      return response.data.card
    },
    enabled: !!id,
  })

  const { data: templateData } = useQuery({
    queryKey: ['template', templateId],
    queryFn: async () => {
      const response = await api.get(`/templates/${templateId}`)
      return response.data.template as Template
    },
    enabled: !!templateId && !id,
  })

  const { data: cardTemplateData } = useQuery({
    queryKey: ['cardTemplate', cardData?.templateId],
    queryFn: async () => {
      const response = await api.get(`/templates/${cardData?.templateId}`)
      return response.data.template as Template
    },
    enabled: !!id && !!cardData?.templateId,
  })

  useEffect(() => {
    if (cardData) {
      setTitle(cardData.title)
      setType(cardData.type)
      if (cardData.fileUrl) {
        setPreview(cardData.fileUrl)
      }
      // 模板类贺卡：从 contentData 还原祝福语
      if (cardData.contentData) {
        try {
          const cd = typeof cardData.contentData === 'string' ? JSON.parse(cardData.contentData) : cardData.contentData
          setMessage(cd?.message || '')
        } catch {
          setMessage('')
        }
      }
      // 如果是模板贺卡，设置预览为模板模式
      if (cardData.templateId) {
        setPreview('__TEMPLATE__')
      }
    }
  }, [cardData])

  useEffect(() => {
    if (!id && templateData) {
      setTitle(templateData.name)
      setType('image')
      try {
        const td = templateData.templateData ? JSON.parse(templateData.templateData) : null
        setMessage(td?.defaultMessage || '')
      } catch {
        setMessage('')
      }
      // 模板预览不依赖 fileUrl
      setPreview('__TEMPLATE__')
    }
  }, [id, templateData])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
      const reader = new FileReader()
      reader.onloadend = () => {
        setPreview(reader.result as string)
      }
      if (selectedFile.type.startsWith('image/')) {
        reader.readAsDataURL(selectedFile)
        setType('image')
      } else if (selectedFile.type.startsWith('video/')) {
        reader.readAsDataURL(selectedFile)
        setType('video')
      }
    }
  }

  const uploadFile = async (file: File): Promise<string> => {
    const formData = new FormData()
    formData.append('file', file)
    const response = await api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return response.data.url
  }

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (id) {
        const response = await api.put(`/cards/${id}`, data)
        return response.data
      } else {
        const response = await api.post('/cards', data)
        return response.data
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cards'] })
      toast.success(id ? '贺卡更新成功' : '贺卡创建成功')
      navigate('/cards')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || '保存失败')
    },
  })

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error('请输入贺卡标题')
      return
    }

    if (!user) {
      toast.error('请先登录')
      navigate('/login')
      return
    }

    setUploading(true)
    try {
      let fileUrl: string | null = null
      let thumbnailUrl: string | null = null
      let currentTemplateId: number | undefined = undefined

      if (file) {
        fileUrl = await uploadFile(file)
        thumbnailUrl = fileUrl
      } else if (preview && preview !== '__TEMPLATE__') {
        fileUrl = preview
        thumbnailUrl = preview
      }

      if (templateId) {
        currentTemplateId = Number(templateId)
      } else if (cardData?.templateId) {
        currentTemplateId = cardData.templateId
      }

      saveMutation.mutate({
        title,
        type,
        fileUrl,
        thumbnailUrl,
        templateId: currentTemplateId,
        contentData: { message },
      })
    } catch (error: any) {
      toast.error('上传失败')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">
        {id ? '编辑贺卡' : '创建贺卡'}
      </h1>

      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            贺卡标题 *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="输入贺卡标题"
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            祝福语（可编辑）
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="输入你想说的话…"
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            rows={3}
          />
        </div>

        {!templateId && !cardData?.templateId && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              上传图片或视频 *
            </label>
            <input
              type="file"
              accept="image/*,video/*"
              onChange={handleFileChange}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
        )}

        {preview && (
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              预览
            </label>
            <div className="border border-gray-300 dark:border-gray-600 rounded-md p-4 bg-gray-50 dark:bg-gray-900">
              {preview === '__TEMPLATE__' && (templateData || cardTemplateData) ? (
                <TemplatePreview template={templateData || cardTemplateData!} message={message} title={title} />
              ) : (
                <div className="relative rounded-md overflow-hidden">
                  {type === 'image' ? (
                    <img src={preview} alt="预览" className="max-w-full h-auto rounded-md" />
                  ) : (
                    <video src={preview} controls className="max-w-full h-auto rounded-md" />
                  )}
                  {(title || message) && (
                    <div className="absolute inset-0 flex flex-col justify-between p-6 pointer-events-none">
                      {title && (
                        <div className="text-center">
                          <div className="text-3xl font-bold text-white drop-shadow-lg">{title}</div>
                        </div>
                      )}
                      {message && (
                        <div className="text-center">
                          <div className="text-lg text-white drop-shadow-lg whitespace-pre-wrap">{message}</div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex space-x-3">
          <button
            onClick={handleSave}
            disabled={uploading || !title.trim() || !preview}
            className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
          >
            {uploading ? '保存中...' : '保存'}
          </button>
          <button
            onClick={() => navigate('/cards')}
            className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600"
          >
            取消
          </button>
        </div>
      </div>
    </div>
  )
}

function TemplatePreview({ template, message, title }: { template: Template; message: string; title: string }) {
  let data: any = null
  try {
    data = template.templateData ? JSON.parse(template.templateData) : null
  } catch {
    data = null
  }

  return (
    <div
      className="w-full aspect-video rounded-md flex flex-col justify-between p-6 relative"
      style={{ background: data?.background || 'linear-gradient(135deg,#0ea5e9,#a78bfa)' }}
    >
      <div className="text-center text-white">
        <div className="text-4xl mb-3">{data?.emoji || '🎁'}</div>
        <div className="text-3xl font-bold drop-shadow-lg">{title || template.name}</div>
        {data?.holidayDate && <div className="text-xs opacity-90 mt-2">{data.holidayDate}</div>}
      </div>
      <div className="text-center text-white">
        <div className="text-lg whitespace-pre-wrap max-w-xl drop-shadow-lg">{message || data?.defaultMessage || ''}</div>
      </div>
    </div>
  )
}

