// Vite 插件在构建时注入的虚拟模块（见 vite.config.ts）。
declare module 'virtual:konoha-festival-videos' {
  const availableVideos: any;
  export default availableVideos;
}
