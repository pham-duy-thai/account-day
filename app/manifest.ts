import type { MetadataRoute } from 'next'
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Ngày Mình Yêu',
    short_name: 'Mình Yêu',
    lang: 'vi',
    start_url: '/',
    display: 'standalone',
    background_color: '#fff8f4',
    theme_color: '#a32b50',
    icons: [192, 512].map((n) => ({
      src: '/love-' + n + '.png',
      sizes: n + 'x' + n,
      type: 'image/png',
      purpose: 'any',
    })),
  }
}
