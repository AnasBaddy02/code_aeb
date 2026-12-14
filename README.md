# code_aeb

## Progressive Web App

Serve the project over HTTPS or from `localhost` to enable installation and offline support; opening `index.html` directly with `file://` does not support service workers. The app shell, logos, and app icons are cached during installation. Question images are cached as they are accessed, and the app offers to download missing images for a selected quiz before it starts. Use the index-page footer button to choose a category and optionally cache its question images for offline use; categories with all images cached are removed from the list. Audio files are loaded from the network and are not currently available offline.

Practice quiz results show category-by-category accuracy, with the breakdown opening automatically and remaining available from the results panel.