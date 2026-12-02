import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        // React gets its own chunk, and each topic's card text gets its own chunk
        // (content-java, content-aws, ...). No file nears Vite's 500 kB warning as
        // topics grow, and editing one topic doesn't change the other chunks.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            {
              name: (id) => 'content-' + id.match(/src[\\/]content[\\/]([\w-]+)\.js/)[1],
              test: /src[\\/]content[\\/](?!index\.js)[\w-]+\.js/,   // topic files, not index.js
            },
          ],
        },
      },
    },
  },
})
