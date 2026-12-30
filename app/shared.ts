export const src = (id: string) => '/api?photo=' + id
export const iso = (t: number) => new Date(t + 25200000).toISOString().slice(0, 10)
export const fmt = (s: string) => s.split('-').reverse().join('/')
export const day = 86400000
export const minPasswordLength = 6

export function imageError(form: FormData) {
  const files = form.getAll('image').filter((v): v is File => typeof v !== 'string' && v.size > 0)
  if (files.length > 10) return 'Chọn tối đa 10 ảnh mỗi lần.'
  if (files.some(file => file.size > 6_000_000)) return 'Mỗi ảnh tối đa 6 MB.'
  if (files.reduce((sum, file) => sum + file.size, 0) > 12_000_000)
    return 'Tổng dung lượng ảnh tối đa 12 MB.'
}
