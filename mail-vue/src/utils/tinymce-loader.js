// Single shared request. A failed or timed-out attempt can be retried.
let loadPromise
export function loadTinyMCE(baseUrl) {
  if (window.tinymce?.init) return Promise.resolve(window.tinymce)
  if (loadPromise) return loadPromise
  loadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = baseUrl + 'tinymce.min.js'
    script.async = true
    let timer
    function finish(error) {
      clearTimeout(timer)
      script.onload = null
      script.onerror = null
      if (error || !window.tinymce?.init) {
        script.remove()
        reject(error || new Error('TinyMCE did not initialize'))
      } else resolve(window.tinymce)
    }
    script.onload = () => finish()
    script.onerror = () => finish(new Error('Unable to load TinyMCE'))
    timer = setTimeout(() => finish(new Error('TinyMCE script timed out')), 15000)
    document.head.appendChild(script)
  }).catch(error => {
    loadPromise = null
    throw error
  })
  return loadPromise
}
