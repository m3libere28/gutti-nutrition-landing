import { defineConfig } from 'vite'
import { readdirSync, readFileSync } from 'node:fs'
import { basename, resolve } from 'path'

// The compact images also fit the narrower columns on tablets.
const phoneImages = new Set(readdirSync(resolve(__dirname, 'assets/phone')))
function responsiveImages(html) {
  return html.replace(/<img\b[^>]*\bsrc="assets\/[\w-]+\/([\w-]+\.webp)"[^>]*>/g, (img, file) => {
    if (!phoneImages.has(file)) return img
    return `<picture class="responsive"><source media="(max-width: 1024px)" srcset="assets/phone/${file}">${img}</picture>`
  })
}

export default defineConfig({
  base: '/',
  plugins: [{
    name: 'site-partials',
    transformIndexHtml: {
      order: 'pre',
      handler(html, { filename }) {
        const page = basename(filename)
        const document = html.replace(/<!-- include:(navigation|head|footer|policies) -->/g, (_, name) => {
          let fragment = readFileSync(resolve(__dirname, 'partials', name + '.html'), 'utf8')
          if (page === 'planner.html' && name === 'head') fragment = fragment.split('<!-- Google tag')[0]
          if (page === 'index.html') fragment = fragment.replaceAll('index.html#', '#')
          return fragment.replaceAll('href="' + page + '"', 'aria-current="page" href="' + page + '"')
        })
        return responsiveImages(document)
      },
    },
  }],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        gutHealth: resolve(__dirname, 'gut-health.html'),
        weightManagement: resolve(__dirname, 'weight-management.html'),
        pickyEaters: resolve(__dirname, 'raising-confident-eaters.html'),
        maternityCare: resolve(__dirname, 'maternity-care.html'),
        wellnessCoaching: resolve(__dirname, 'wellness-coaching.html'),
        workshops: resolve(__dirname, 'workshops.html'),
        resources: resolve(__dirname, 'resources.html'),
        planner: resolve(__dirname, 'planner.html'),
        blogTemplate: resolve(__dirname, 'blog-template.html'),
        check: resolve(__dirname, 'check.html'),
        checkStatus: resolve(__dirname, 'check_status.html'),
        movement: resolve(__dirname, 'blog-movement.html'),
        blogBloating: resolve(__dirname, 'blog-bloating.html'),
        blogMetabolism: resolve(__dirname, 'blog-metabolism.html'),
        blogPediatric: resolve(__dirname, 'blog-pediatric.html'),
        blogSibo: resolve(__dirname, 'blog-sibo.html'),
        blogMomBurnout: resolve(__dirname, 'blog-mom-burnout.html'),
        blogFertility: resolve(__dirname, 'blog-fertility.html'),
        blogFourthTrimester: resolve(__dirname, 'blog-fourth-trimester.html'),
        confirmation: resolve(__dirname, 'confirmation.html'),
        quiz: resolve(__dirname, 'quiz.html'),
      },
    },
  },
})
