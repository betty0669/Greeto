import { Link } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

export default function HomePage() {
  const { user } = useAuthStore()

  return (
    <div className="text-center">
      <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
        欢迎使用 Greeto
      </h1>
      <p className="text-xl text-gray-600 dark:text-gray-300 mb-8">
        在特殊的日子里，给朋友们发送精美的电子贺卡
      </p>

      <div className="grid md:grid-cols-3 gap-6 mt-12">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <div className="text-4xl mb-4">🎨</div>
          <h3 className="text-xl font-semibold mb-2">精美模板</h3>
          <p className="text-gray-600 dark:text-gray-400">
            多种风格的贺卡模板，支持图片和短视频
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <div className="text-4xl mb-4">📅</div>
          <h3 className="text-xl font-semibold mb-2">定时发送</h3>
          <p className="text-gray-600 dark:text-gray-400">
            提前制定贺卡，在指定时间自动发送
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <div className="text-4xl mb-4">🔔</div>
          <h3 className="text-xl font-semibold mb-2">智能提醒</h3>
          <p className="text-gray-600 dark:text-gray-400">
            自动提醒您重要的日期，不错过任何祝福
          </p>
        </div>
      </div>

      <div className="mt-12">
        {user ? (
          <div className="space-x-4">
            <Link
              to="/editor"
              className="inline-block px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium"
            >
              开始制作贺卡
            </Link>
            <Link
              to="/contacts"
              className="inline-block px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 font-medium"
            >
              管理联系人
            </Link>
          </div>
        ) : (
          <div className="space-x-4">
            <Link
              to="/editor"
              className="inline-block px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium"
            >
              开始制作贺卡
            </Link>
            <Link
              to="/register"
              className="inline-block px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 font-medium"
            >
              免费注册
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}

