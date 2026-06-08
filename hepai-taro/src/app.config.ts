export default {
  pages: [
    'pages/login/index',
    'pages/onboarding/index',
    'pages/profile-confirm/index',
    'pages/home/index',
    'pages/match/index',
    'pages/inbox/index',
    'pages/crm/index',
    'pages/profile/index',
    'pages/scan/index',
    'pages/scan-result/index',
    'pages/icebreaker/index',
  ],
  subPackages: [
    {
      root: 'packageMeetup',
      pages: [
        'pages/meetup-send/index',
        'pages/meetup-detail/index',
        'pages/find-mode/index',
        'pages/find-missed/index',
        'pages/memo/index',
      ],
    },
    {
      root: 'packageCrm',
      pages: [
        'pages/card-detail/index',
        'pages/contact-detail/index',
      ],
    },
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#f9f9f9',
    navigationBarTitleText: '和拍 Pro',
    navigationBarTextStyle: 'black',
    navigationStyle: 'custom',
  },
  lazyCodeLoading: 'requiredComponents',
}
