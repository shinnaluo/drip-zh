// 所有文案都写死：这里只剩源码与图标署名，不再有需要翻译的按钮
export const getLinks = () => ({
  // 本分支的源码。上游 drip 的 GitLab / 网站 / 捐助页都不再对外露出：
  // 那些地址属于另一个团队，点进去会把人送错地方
  gitlab: {
    url: 'https://github.com/shinnaluo/drip-zh',
    text: 'GitHub',
  },
  upstream: {
    url: 'https://gitlab.com/bloodyhealth/drip',
    text: 'drip',
  },
  smashicons: {
    url: 'https://smashicons.com/',
    text: 'Smashicons',
  },
  pause08: {
    url: 'https://www.flaticon.com/authors/pause08',
    text: 'Pause08',
  },
  kazachek: {
    url: 'https://www.flaticon.com/authors/kirill-kazachek',
    text: 'Kirill Kazachek',
  },
  freepik: {
    url: 'https://www.flaticon.com/authors/freepik',
    text: 'Freepik',
  },
  flaticon: {
    url: 'https://www.flaticon.com',
    text: 'Flaticon',
  },
})
