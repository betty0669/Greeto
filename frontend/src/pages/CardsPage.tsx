import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import api from '../utils/api'
import toast from 'react-hot-toast'
import { format } from 'date-fns'
import { useMemo, useState } from 'react'

interface Card {
  id: number
  title: string
  type: 'image' | 'video'
  thumbnailUrl?: string
  fileUrl?: string
  createdAt: string
  templateId?: number
  contentData?: string
  templateName?: string
}

interface Contact {
  id: number
  name: string
  email?: string
  phone?: string
  wechatId?: string
}

interface Template {
  id: number
  name: string
  category: string
  type: 'image' | 'video'
  thumbnailUrl?: string
  templateData?: string
}

export default function CardsPage() {
  const queryClient = useQueryClient()
  const [sendModalOpen, setSendModalOpen] = useState(false)
  const [sendingCard, setSendingCard] = useState<Card | null>(null)
  const [sendMethods, setSendMethods] = useState<('email' | 'sms' | 'wechat')[]>(['wechat'])
  const [selectedContactIds, setSelectedContactIds] = useState<number[]>([])
  const [scheduledTime, setScheduledTime] = useState<string>('')
  const [remindSelf, setRemindSelf] = useState(false)
  const [reminderPhone, setReminderPhone] = useState('')
  const [videoPreviewOpen, setVideoPreviewOpen] = useState(false)
  const [previewingCard, setPreviewingCard] = useState<Card | null>(null)

  const { data: cardsData } = useQuery({
    queryKey: ['cards'],
    queryFn: async () => {
      const response = await api.get('/cards')
      return response.data.cards as Card[]
    },
  })

  const { data: contactsData } = useQuery({
    queryKey: ['contacts'],
    queryFn: async () => {
      const response = await api.get('/contacts')
      return response.data.contacts as Contact[]
    },
  })

  const { data: templatesData } = useQuery({
    queryKey: ['templates'],
    queryFn: async () => {
      const response = await api.get('/templates')
      return response.data.templates as Template[]
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/cards/${id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cards'] })
      toast.success('贺卡删除成功')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || '删除失败')
    },
  })

  const handleDelete = (id: number) => {
    if (confirm('确定要删除这张贺卡吗？')) {
      deleteMutation.mutate(id)
    }
  }

  const openSendModal = (card: Card) => {
    setSendingCard(card)
    setSelectedContactIds([])
    setSendMethods(['wechat'])
    setScheduledTime('')
    setRemindSelf(false)
    setReminderPhone('')
    setSendModalOpen(true)
  }

  const closeSendModal = () => {
    setSendModalOpen(false)
    setSendingCard(null)
    setSelectedContactIds([])
    setSendMethods(['wechat'])
    setScheduledTime('')
    setRemindSelf(false)
    setReminderPhone('')
  }

  const sendMutation = useMutation({
    mutationFn: async () => {
      if (!sendingCard) throw new Error('未选择贺卡')
      if (selectedContactIds.length === 0) throw new Error('请选择联系人')
      if (sendMethods.length === 0) throw new Error('请选择发送方式')
      if (!scheduledTime) throw new Error('请选择发送时间')

      if (remindSelf) {
        if (!reminderPhone) throw new Error('请输入提醒手机号码')
        const phoneRegex = /^1[3-9]\d{9}$/
        if (!phoneRegex.test(reminderPhone)) throw new Error('手机号码格式不正确')
      }

      const now = new Date()
      const scheduledDate = new Date(scheduledTime)
      
      if (scheduledDate <= now) {
        throw new Error('发送时间必须晚于当前时间')
      }

      const payload: any = {
        cardId: sendingCard.id,
        tasks: [],
        reminder: remindSelf ? {
          phone: reminderPhone,
        } : null,
      }
      
      selectedContactIds.forEach((contactId) => {
        sendMethods.forEach((method) => {
          payload.tasks.push({
            cardId: sendingCard.id,
            contactId,
            sendMethod: method,
            scheduledTime: scheduledDate.toISOString(),
          })
        })
      })

      const resp = await api.post('/schedules/batch', payload)
      return resp.data
    },
    onSuccess: (data) => {
      toast.success(data?.message || '定时任务已创建')
      closeSendModal()
      queryClient.invalidateQueries({ queryKey: ['schedules'] })
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || error.message || '发送失败')
    },
  })

  const contactOptions = useMemo(() => contactsData || [], [contactsData])

  const getTemplateById = (templateId: number) => {
    return templatesData?.find((t) => t.id === templateId)
  }

  const renderCardPreview = (card: Card) => {
    if (card.templateId) {
      const template = getTemplateById(card.templateId)
      if (template) {
        let data: any = null
        try {
          data = template.templateData ? JSON.parse(template.templateData) : null
        } catch {
          data = null
        }
        
        let message = ''
        if (card.contentData) {
          try {
            const cd = typeof card.contentData === 'string' ? JSON.parse(card.contentData) : card.contentData
            message = cd?.message || ''
          } catch {
            message = ''
          }
        }

        return (
          <div className="relative w-full h-full">
            <div
              className="w-full h-full flex flex-col justify-between p-4"
              style={{ background: data?.background || 'linear-gradient(135deg,#0ea5e9,#a78bfa)' }}
            >
              <div className="text-center text-white">
                <div className="text-3xl mb-2">{data?.emoji || '🎁'}</div>
                <div className="text-2xl font-bold drop-shadow-lg">{card.title}</div>
                {data?.holidayDate && <div className="text-xs opacity-90 mt-1">{data.holidayDate}</div>}
              </div>
              <div className="text-center text-white">
                <div className="text-sm whitespace-pre-wrap max-w-xl drop-shadow-lg">{message || data?.defaultMessage || ''}</div>
              </div>
            </div>
          </div>
        )
      }
    }

    if (card.thumbnailUrl) {
      if (card.type === 'image') {
        let message = ''
        if (card.contentData) {
          try {
            const cd = typeof card.contentData === 'string' ? JSON.parse(card.contentData) : card.contentData
            message = cd?.message || ''
          } catch {
            message = ''
          }
        }
        return (
          <div className="relative w-full h-full">
            <img
              src={card.thumbnailUrl}
              alt={card.title}
              className="w-full h-full object-cover"
            />
            {(card.title || message) && (
              <div className="absolute inset-0 flex flex-col justify-between p-3 pointer-events-none">
                {card.title && (
                  <div className="text-center">
                    <div className="text-xl font-bold text-white drop-shadow-lg">{card.title}</div>
                  </div>
                )}
                {message && (
                  <div className="text-center">
                    <div className="text-sm text-white drop-shadow-lg whitespace-pre-wrap">{message}</div>
                  </div>
                )}
              </div>
            )}
            <div className="absolute top-2 right-2 bg-black/50 rounded-full p-1.5">
              <span className="text-white text-sm">📷</span>
            </div>
          </div>
        )
      } else {
        return (
          <div className="relative w-full h-full group cursor-pointer" onClick={() => openVideoPreview(card)}>
            <video
              src={card.fileUrl}
              className="w-full h-full object-cover"
              controls={false}
            />
            <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="text-white text-4xl">▶️</div>
            </div>
          </div>
        )
      }
    }

    return (
      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary-500 to-purple-500">
        <div className="text-white text-center px-4">
          <div className="text-2xl font-semibold">{card.title}</div>
          <div className="text-xs opacity-90 mt-2">模板贺卡</div>
        </div>
      </div>
    )
  }

  const openVideoPreview = (card: Card) => {
    setPreviewingCard(card)
    setVideoPreviewOpen(true)
  }

  const closeVideoPreview = () => {
    setVideoPreviewOpen(false)
    setPreviewingCard(null)
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">我的贺卡</h1>
        <Link
          to="/editor"
          className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
        >
          创建新贺卡
        </Link>
      </div>

      {cardsData && cardsData.length === 0 ? (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          <p className="mb-4">还没有创建贺卡</p>
          <Link
            to="/editor"
            className="inline-block px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
          >
            开始创建
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {cardsData?.map((card) => (
            <div
              key={card.id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden"
            >
              <div className="aspect-video bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                {renderCardPreview(card)}
              </div>
              <div className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {card.title}
                  </h3>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => openSendModal(card)}
                      className="p-2 text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded-full transition-colors"
                      title="发送"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                    </button>
                    <Link
                      to={`/editor/${card.id}`}
                      className="p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700 rounded-full transition-colors"
                      title="编辑"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </Link>
                    <button
                      onClick={() => handleDelete(card.id)}
                      className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-full transition-colors"
                      title="删除"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {card.createdAt ? format(new Date(card.createdAt), 'yyyy-MM-dd HH:mm') : '-'}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {sendModalOpen && sendingCard && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-xl w-full max-w-lg mx-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">发送贺卡</h2>
              <button
                onClick={closeSendModal}
                className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div className="text-sm text-gray-600 dark:text-gray-400">
                当前贺卡：<span className="font-medium text-gray-900 dark:text-white">{sendingCard.title}</span>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  发送方式（可多选）
                </label>
                <div className="space-y-2">
                  {[
                    { value: 'wechat', label: '微信' },
                    { value: 'sms', label: '短信' },
                    { value: 'email', label: '邮件' },
                  ].map((method) => (
                    <label key={method.value} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sendMethods.includes(method.value as any)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSendMethods([...sendMethods, method.value as any])
                          } else {
                            setSendMethods(sendMethods.filter((m) => m !== method.value))
                          }
                        }}
                      />
                      <span className="text-sm text-gray-900 dark:text-white">{method.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  发送时间
                </label>
                <input
                  type="datetime-local"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  min={new Date().toISOString().slice(0, 16)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={remindSelf}
                    onChange={(e) => setRemindSelf(e.target.checked)}
                  />
                  <span className="text-sm text-gray-900 dark:text-white">提醒自己</span>
                </label>
                {remindSelf && (
                  <div className="mt-2">
                    <input
                      type="tel"
                      placeholder="请输入手机号码"
                      value={reminderPhone}
                      onChange={(e) => setReminderPhone(e.target.value)}
                      maxLength={11}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  选择联系人（可多选）
                </label>
                <div className="max-h-56 overflow-auto border border-gray-200 dark:border-gray-700 rounded-md">
                  {contactOptions.length === 0 ? (
                    <div className="p-3 text-sm text-gray-500 dark:text-gray-400">暂无联系人</div>
                  ) : (
                    contactOptions.map((c) => {
                      const checked = selectedContactIds.includes(c.id)
                      return (
                        <label
                          key={c.id}
                          className="flex items-center gap-2 px-3 py-2 border-b border-gray-100 dark:border-gray-700 last:border-b-0 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setSelectedContactIds((prev) =>
                                e.target.checked ? [...prev, c.id] : prev.filter((id) => id !== c.id)
                              )
                            }}
                          />
                          <span className="text-sm text-gray-900 dark:text-white">{c.name}</span>
                        </label>
                      )
                    })
                  )}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  提示：微信/短信/邮件会按联系人资料里对应字段发送；缺失会导致该联系人发送失败。
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => sendMutation.mutate()}
                  disabled={sendMutation.isPending || selectedContactIds.length === 0 || sendMethods.length === 0 || !scheduledTime}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
                >
                  {sendMutation.isPending ? '发送中…' : '发送'}
                </button>
                <button
                  onClick={closeSendModal}
                  className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600"
                >
                  取消
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {videoPreviewOpen && previewingCard && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50" onClick={closeVideoPreview}>
          <div className="relative w-full max-w-4xl mx-4" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={closeVideoPreview}
              className="absolute -top-12 right-0 text-white hover:text-gray-300 text-2xl"
            >
              ✕
            </button>
            <video
              src={previewingCard.fileUrl}
              controls
              autoPlay
              className="w-full rounded-lg"
            />
          </div>
        </div>
      )}
    </div>
  )
}

