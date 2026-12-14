# code_aeb

## Progressive Web App

Serve the project over HTTPS or from `localhost` to enable installation and offline support; opening `index.html` directly with `file://` does not support service workers. The app shell, logos, and app icons are cached during installation. Question images are cached as they are accessed, and the app offers to download any missing images for a selected quiz before it starts. Audio files are loaded from the network and are not currently available offline.

Practice quiz results show category-by-category accuracy, with the breakdown opening automatically and remaining available from the results panel.