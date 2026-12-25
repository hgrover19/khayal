import { createRoot } from 'react-dom/client'
import { App } from './App'
import { isPreview, sampleEntries } from './lib/demo'
import { getEntries, replaceEntries } from './lib/store'
import './index.css'

if (isPreview && Object.keys(getEntries()).length === 0) replaceEntries(sampleEntries())

createRoot(document.getElementById('root')!).render(<App />)
