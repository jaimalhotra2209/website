const fs = require('fs-extra');
const path = require('path');
const { marked } = require('marked');

// Configure marked for better HTML output
marked.setOptions({
  gfm: true,
  breaks: true
});

// HTML template function
function createHTMLTemplate(title, content, currentPage = '') {
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <link rel="stylesheet" href="/css/style.css">
</head>
<body>
    <header>
        <nav>
            <div class="nav-container">
                <a href="/" class="logo">My Site</a>
                <ul class="nav-links">
                    <li><a href="/" ${currentPage === 'home' ? 'class="active"' : ''}>Home</a></li>
                    <li><a href="/blog" ${currentPage === 'blog' ? 'class="active"' : ''}>Blog</a></li>
                    <li><a href="/faq" ${currentPage === 'faq' ? 'class="active"' : ''}>FAQ</a></li>
                    <li><a href="/contact" ${currentPage === 'contact' ? 'class="active"' : ''}>Contact</a></li>
                </ul>
            </div>
        </nav>
    </header>
    
    <main>
        ${content}
    </main>
    
    <footer>
        <p>&copy; 2024 My Site. Built with simplicity.</p>
    </footer>
</body>
</html>`;
}

// Build function
async function build() {
  try {
    // Create dist directory
    await fs.ensureDir('dist');
    await fs.ensureDir('dist/css');
    await fs.ensureDir('dist/blog');
    
    // Copy static assets
    await fs.copy('src/css', 'dist/css');
    await fs.copy('src/images', 'dist/images').catch(() => {});
    
    // Build pages
    const pages = [
      { src: 'src/pages/home.md', dest: 'dist/index.html', title: 'Home', currentPage: 'home' },
      { src: 'src/pages/faq.md', dest: 'dist/faq.html', title: 'FAQ', currentPage: 'faq' },
      { src: 'src/pages/contact.md', dest: 'dist/contact.html', title: 'Contact', currentPage: 'contact' }
    ];
    
    for (const page of pages) {
      if (await fs.pathExists(page.src)) {
        const markdown = await fs.readFile(page.src, 'utf-8');
        const htmlContent = marked(markdown);
        const fullHTML = createHTMLTemplate(page.title, htmlContent, page.currentPage);
        await fs.writeFile(page.dest, fullHTML);
        console.log(`Built: ${page.dest}`);
      }
    }
    
    // Build blog
    const blogDir = 'src/blog';
    if (await fs.pathExists(blogDir)) {
      const blogFiles = await fs.readdir(blogDir);
      const markdownFiles = blogFiles.filter(file => file.endsWith('.md'));
      
      // Create blog index
      let blogIndexContent = '<h1>Blog</h1><div class="blog-list">';
      
      for (const file of markdownFiles) {
        const filePath = path.join(blogDir, file);
        const markdown = await fs.readFile(filePath, 'utf-8');
        const lines = markdown.split('\n');
        
        // Extract title from first line (assuming it starts with #)
        let title = file.replace('.md', '');
        if (lines[0].startsWith('# ')) {
          title = lines[0].substring(2);
        }
        
        const slug = file.replace('.md', '');
        blogIndexContent += `
          <article class="blog-preview">
            <h2><a href="/blog/${slug}.html">${title}</a></h2>
            <p>${lines.slice(1).join('\n').substring(0, 150)}...</p>
          </article>
        `;
        
        // Create individual blog post
        const htmlContent = marked(markdown);
        const blogHTML = createHTMLTemplate(title, htmlContent, 'blog');
        await fs.writeFile(`dist/blog/${slug}.html`, blogHTML);
      }
      
      blogIndexContent += '</div>';
      const blogIndexHTML = createHTMLTemplate('Blog', blogIndexContent, 'blog');
      await fs.writeFile('dist/blog.html', blogIndexHTML);
      console.log('Built: dist/blog.html');
    }
    
    console.log('Build completed successfully!');
  } catch (error) {
    console.error('Build failed:', error);
  }
}

build(); 