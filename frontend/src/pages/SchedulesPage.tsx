import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../utils/api'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

interface Schedule {
  id: number
  cardId: number
  cardTitle: string
  cardType: string
  contactId?: number
  contactName?: string
  recipientEmail?: string
  recipientPhone?: string
  recipientWechat?: string
  sendMethod: string
  scheduledTime: string
  status: string
}

export default function SchedulesPage() {
  const queryClient = useQueryClient()
  const [filterSendMethod, setFilterSendMethod] = useState<string>('all')
  const [filterRecipient, setFilterRecipient] = useState<string>('')
  const [filterStartDate, setFilterStartDate] = useState<string>('')
  const [filterEndDate, setFilterEndDate] = useState<string>('')

  const { data: schedulesData, isLoading, error } = useQuery({
    queryKey: ['schedules'],
    queryFn: async () => {
      try {
        const response = await api.get('/schedules')
        return response.data.tasks as Schedule[]
      } catch (err: any) {
        if (err.response?.status === 403) {
          throw new Error('订阅已过期，请续费后使用')
        }
        throw err
      }
    },
    retry: false,
    refetchOnWindowFocus: false,
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/schedules/${id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedules'] })
      toast.success('定时任务删除成功')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || '删除失败')
    },
  })

  const handleDelete = (id: number) => {
    if (confirm('确定要删除这个定时任务吗？')) {
      deleteMutation.mutate(id)
    }
  }

  const handleCancel = (id: number) => {
    if (confirm('确定要取消这个定时任务吗？')) {
      deleteMutation.mutate(id)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
      case 'processing':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
      case 'completed':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'failed':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return '待发送'
      case 'processing':
        return '发送中'
      case 'completed':
        return '已发送'
      case 'failed':
        return '发送失败'
      default:
        return status
    }
  }

  const getSendMethodText = (method: string) => {
    switch (method) {
      case 'email':
        return '邮件'
      case 'sms':
        return '短信'
      case 'wechat':
        return '微信'
      default:
        return method
    }
  }

  const formatScheduledTime = (time: string) => {
    try {
      const date = new Date(time)
      if (isNaN(date.getTime())) {
        return '无效时间'
      }
      return format(date, 'yyyy-MM-dd HH:mm')
    } catch (error) {
      return '无效时间'
    }
  }

  const getRecipientKey = (schedule: Schedule) => {
    return schedule.contactName || 
           schedule.recipientEmail || 
           schedule.recipientPhone || 
           schedule.recipientWechat || 
           '未知'
  }

  const getRecipientDisplay = (schedule: Schedule) => {
    return schedule.contactName || 
           schedule.recipientEmail || 
           schedule.recipientPhone || 
           schedule.recipientWechat || 
           '未知'
  }

  const groupSchedulesByRecipient = (schedules: Schedule[]) => {
    const groups: Record<string, Schedule[]> = {}
    schedules.forEach(schedule => {
      const key = getRecipientKey(schedule)
      if (!groups[key]) {
        groups[key] = []
      }
      groups[key].push(schedule)
    })
    return groups
  }

  const filteredSchedules = (schedulesData || []).filter(schedule => {
    if (filterSendMethod !== 'all' && schedule.sendMethod !== filterSendMethod) {
      return false
    }
    if (filterRecipient) {
      const recipient = getRecipientDisplay(schedule)
      if (!recipient.toLowerCase().includes(filterRecipient.toLowerCase())) {
        return false
      }
    }
    if (filterStartDate) {
      const scheduleDate = new Date(schedule.scheduledTime)
      const start = new Date(filterStartDate)
      if (scheduleDate < start) {
        return false
      }
    }
    if (filterEndDate) {
      const scheduleDate = new Date(schedule.scheduledTime)
      const end = new Date(filterEndDate)
      end.setHours(23, 59, 59, 999)
      if (scheduleDate > end) {
        return false
      }
    }
    return true
  })

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">定时任务</h1>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6 border border-gray-200 dark:border-gray-700">
        <div className="grid md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              发送方式
            </label>
            <select
              value={filterSendMethod}
              onChange={(e) => setFilterSendMethod(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="all">全部</option>
              <option value="email">邮件</option>
              <option value="sms">短信</option>
              <option value="wechat">微信</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              收件人
            </label>
            <input
              type="text"
              value={filterRecipient}
              onChange={(e) => setFilterRecipient(e.target.value)}
              placeholder="搜索收件人"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              开始时间
            </label>
            <input
              type="datetime-local"
              value={filterStartDate}
              onChange={(e) => setFilterStartDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              结束时间
            </label>
            <input
              type="datetime-local"
              value={filterEndDate}
              onChange={(e) => setFilterEndDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          加载中...
        </div>
      ) : error ? (
        <div className="text-center py-12 text-red-500">
          {error instanceof Error ? error.message : '加载失败，请稍后重试'}
        </div>
      ) : filteredSchedules.length === 0 ? (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          没有符合条件的定时任务
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden border border-gray-200 dark:border-gray-700">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    贺卡标题
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    收件人
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    发送方式
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    定时时间
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    状态
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {filteredSchedules.map((schedule) => (
                  <tr key={schedule.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {schedule.cardTitle}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {getRecipientDisplay(schedule)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {getSendMethodText(schedule.sendMethod)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {formatScheduledTime(schedule.scheduledTime)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(schedule.status)}`}
                      >
                        {getStatusText(schedule.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex space-x-2">
                        {schedule.status === 'pending' && (
                          <button
                            onClick={() => handleCancel(schedule.id)}
                            className="p-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30 rounded-full transition-colors"
                            title="取消发送"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(schedule.id)}
                          className="p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-600 rounded-full transition-colors"
                          title="删除记录"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

