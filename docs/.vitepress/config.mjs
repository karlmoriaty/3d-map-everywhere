import { defineConfig } from 'vitepress'

export default defineConfig({
  title: '3D Map Portfolio',
  description: 'Ten walkable 3D scenes that run directly in the browser.',
  base: '/3d-map-everywhere/docs/',
  cleanUrls: true,
  lastUpdated: true,

  head: [
    ['meta', { name: 'theme-color', content: '#1a1a1a' }],
  ],

  themeConfig: {
    nav: [
      { text: 'Home', link: '/' },
      { text: 'Live Site', link: 'https://karlmoriaty.github.io/3d-map-everywhere/' },
      { text: 'GitHub', link: 'https://github.com/karlmoriaty/3d-map-everywhere' },
      { text: 'Wiki', link: 'https://github.com/karlmoriaty/3d-map-everywhere/wiki' },
    ],

    sidebar: [
      {
        text: 'Overview',
        items: [
          { text: 'Introduction', link: '/guide/introduction' },
          { text: 'Quick Start', link: '/guide/quick-start' },
        ],
      },
      {
        text: 'Maps',
        items: [
          { text: 'Map Guide', link: '/maps/overview' },
          { text: 'Controls Reference', link: '/maps/controls' },
        ],
      },
      {
        text: 'Technical',
        items: [
          { text: 'Architecture', link: '/technical/architecture' },
          { text: 'Development', link: '/technical/development' },
          { text: 'Deployment', link: '/technical/deployment' },
        ],
      },
      {
        text: 'Reference',
        items: [
          { text: 'map.json Contract', link: '/reference/mapjson' },
          { text: 'Assets & Licensing', link: '/reference/licensing' },
          { text: 'FAQ', link: '/reference/faq' },
        ],
      },
    ],

    socialLinks: [
      { icon: 'github', link: 'https://github.com/karlmoriaty/3d-map-everywhere' },
    ],

    footer: {
      message: 'MIT licensed · Built with Three.js and raw WebGL 2',
      copyright: 'Copyright © 2026 karlmoriaty',
    },

    search: {
      provider: 'local',
    },

    outline: {
      level: [2, 3],
    },

    docFooter: {
      prev: 'Previous page',
      next: 'Next page',
    },
  },
})
