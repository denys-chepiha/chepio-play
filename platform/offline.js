export function registerOffline(base) {
  if (!import.meta.env.PROD || !window.isSecureContext || !('serviceWorker' in navigator)) return
  const root = new URL(base, location.href)
  const install = () => navigator.serviceWorker.register(new URL('sw.js',root), {scope:root.href,updateViaCache:'none'}).catch(() => {
    const status = document.getElementById('announcement')
    if (status) status.textContent='Для первого сохранения игр без сети открой Chepio Play при подключённом интернете.'
  })
  if (document.readyState === 'complete') install()
  else window.addEventListener('load',install,{once:true})
}
