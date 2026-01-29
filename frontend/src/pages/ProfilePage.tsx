import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../store/authStore'
import api from '../utils/api'
import toast from 'react-hot-toast'

export default function ProfilePage() {
  const { user, setAuth, subscription } = useAuthStore()
  const queryClient = useQueryClient()
  const [formData, setFormData] = useState({
    displayName: '',
    avatarUrl: '',
  })

  const { data: userData } = useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      const response = await api.get('/auth/me')
      return response.data
    },
  })

  useEffect(() => {
    if (userData) {
      setFormData({
        displayName: userData.user.displayName || '',
        avatarUrl: userData.user.avatarUrl || '',
      })
      if (userData.subscription) {
        useAuthStore.getState().setSubscription(userData.subscription)
      }
    }
  }, [userData])

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await api.put('/auth/me', data)
      return response.data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['user'] })
      if (user) {
        setAuth(
          { ...user, displayName: data.user.displayName, avatarUrl: data.user.avatarUrl },
          useAuthStore.getState().token || ''
        )
      }
      toast.success('更新成功')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || '更新失败')
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    updateMutation.mutate(formData)
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">个人资料</h1>

      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md space-y-6">
        <div>
          <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">基本信息</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                用户名
              </label>
              <input
                type="text"
                value={user?.username || ''}
                disabled
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                邮箱
              </label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                显示名称
              </label>
              <input
                type="text"
                value={formData.displayName}
                onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                头像URL
              </label>
              <input
                type="url"
                value={formData.avatarUrl}
                onChange={(e) => setFormData({ ...formData, avatarUrl: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
            >
              更新
            </button>
          </form>
        </div>

        <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
          <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">订阅信息</h2>
          {subscription ? (
            <div className="space-y-2 text-sm">
              <p className="text-gray-600 dark:text-gray-400">
                计划类型: {subscription.planType === 'trial' ? '免费试用' : '付费'}
              </p>
              <p className="text-gray-600 dark:text-gray-400">
                状态: {subscription.isActive ? '有效' : '已过期'}
              </p>
              {subscription.endDate && (
                <p className="text-gray-600 dark:text-gray-400">
                  到期时间: {new Date(subscription.endDate).toLocaleDateString('zh-CN')}
                </p>
              )}
              {subscription.daysRemaining !== null && (
                <p className="text-gray-600 dark:text-gray-400">
                  剩余天数: {subscription.daysRemaining} 天
                </p>
              )}
            </div>
          ) : (
            <p className="text-gray-500 dark:text-gray-400">暂无订阅信息</p>
          )}
        </div>
      </div>
    </div>
  )
}

