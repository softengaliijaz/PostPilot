const savedTheme = localStorage.getItem('postpilot-theme') || 'system';
const darkTheme = savedTheme === 'dark' || (savedTheme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
document.documentElement.dataset.theme = darkTheme ? 'dark' : 'light';
