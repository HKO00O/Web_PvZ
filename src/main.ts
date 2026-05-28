import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import './assets/global.less'

createApp(App).use(createPinia()).mount('#app')
