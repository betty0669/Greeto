import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import api from '../utils/api'

interface Template {
  id: number
  name: string
  category: string
  type: 'image' | 'video'
  thumbnailUrl?: string
  templateData?: string
}

export default function TemplatesPage() {
  const { data: templatesData } = useQuery({
    queryKey: ['templates'],
    queryFn: async () => {
      const response = await api.get('/templates', { params: { category: 'holiday' } })
      return response.data.templates as Template[]
    },
  })

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">节假日贺卡模板</h1>

      {templatesData && templatesData.length === 0 ? (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          暂无模板
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templatesData?.map((template) => {
            let data: any = null
            try {
              data = template.templateData ? JSON.parse(template.templateData) : null
            } catch {
              data = null
            }

            return (
              <div
                key={template.id}
                className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow relative group"
              >
                <div
                  className="aspect-video flex items-center justify-center p-4"
                  style={{ background: data?.background || 'linear-gradient(135deg,#0ea5e9,#a78bfa)' }}
                >
                  <div className="text-center text-white">
                    <div className="text-3xl mb-2">{data?.emoji || '🎁'}</div>
                    <div className="text-lg font-semibold">{template.name}</div>
                    {data?.holidayDate && <div className="text-xs opacity-90 mt-1">{data.holidayDate}</div>}
                    {data?.defaultMessage && (
                      <div className="text-xs opacity-90 mt-2 line-clamp-2">{data.defaultMessage}</div>
                    )}
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {template.name}
                    </h3>
                    <Link
                      to={`/editor?templateId=${template.id}`}
                      className="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 font-medium transition-colors"
                    >
                      使用模板
                    </Link>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

