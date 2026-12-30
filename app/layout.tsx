import { Viewport } from './ui'
import './fonts.css'
import './style.css'
import './studio.css'
import './system.css'
export const viewport = { interactiveWidget: 'resizes-content' as const }
export const metadata = {
  icons: { icon: '/love-192.png', apple: '/love-180.png' },
  appleWebApp: { capable: true, title: 'Ngày Mình Yêu' },
  title: 'Ngày Mình Yêu',
  description: 'Một góc nhỏ dành riêng cho hai đứa.',
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <Viewport />
        {children}
      </body>
    </html>
  )
}
