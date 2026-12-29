export function validateHttpUrl(value: string): string | null {
  if (!value.trim()) return 'URLを入力してください。'

  try {
    const url = new URL(value.trim())
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return 'HTTPまたはHTTPSのURLを入力してください。'
    }
    if (!url.hostname.includes('.')) return '有効なホスト名を含むURLを入力してください。'
    return null
  } catch {
    return 'URLの形式を確認してください。'
  }
}
