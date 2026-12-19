// npx --yes tailwindcss@3.4.17 -c scripts/priority-tailwind.cjs -o utilities.css --minify
module.exports = {
  content: ['./scripts/build-priority.mjs','./takamatsu/index.html','./js/regional.js'],
  theme: {extend: {colors: {primary:'#162e39',secondary:'#214957',accent:'#876227',accentHover:'#62461c',light:'#f6f7f7',dark:'#102431'}}}
};
