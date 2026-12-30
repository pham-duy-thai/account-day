import './style.css'
export const metadata = {
  icons: { apple: '/love-180.png' },
  appleWebApp: { capable: true, title: 'Ngày Mình Yêu' },
  title: 'Ngày Mình Yêu',
  description: 'Một góc nhỏ dành riêng cho hai đứa.',
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  )
}
