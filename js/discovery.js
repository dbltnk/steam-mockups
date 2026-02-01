/**
 * Steam Mockup SPA - Discovery Queue
 * Handles the discovery queue carousel and navigation
 */

const Discovery = {
    games: [],
    currentIndex: 0,
    mediaItems: [],
    currentMediaIndex: 0,
    detailsVisible: false,

    /**
     * Initialize the discovery queue
     */
    init(games) {
        this.games = games;
        this.currentIndex = 0;
        this.detailsVisible = false;

        if (games.length === 0) {
            this.showEmptyState();
            return;
        }

        this.setupEventListeners();
        this.render();
    },

    /**
     * Set up event listeners for navigation
     */
    setupEventListeners() {
        const prevBtn = document.getElementById('prev-btn');
        const nextBtn = document.getElementById('next-btn');
        const thumbPrev = document.getElementById('thumb-prev');
        const thumbNext = document.getElementById('thumb-next');
        const detailsBtn = document.getElementById('queue-details-btn');
        const nextGameBtn = document.getElementById('queue-next-btn');

        // Remove old listeners by cloning elements
        prevBtn.replaceWith(prevBtn.cloneNode(true));
        nextBtn.replaceWith(nextBtn.cloneNode(true));

        // Re-get elements after cloning
        const newPrevBtn = document.getElementById('prev-btn');
        const newNextBtn = document.getElementById('next-btn');

        // Game navigation (side buttons)
        newPrevBtn.addEventListener('click', () => this.prev());
        newNextBtn.addEventListener('click', () => this.next());

        // Next button in sidebar
        nextGameBtn.addEventListener('click', () => this.next());

        // Thumbnail scroll navigation
        thumbPrev.addEventListener('click', () => this.scrollThumbnails(-1));
        thumbNext.addEventListener('click', () => this.scrollThumbnails(1));

        // Show/Hide Details button
        detailsBtn.addEventListener('click', () => this.toggleDetails());

        // Media navigation (arrows on main media)
        document.getElementById('media-prev').addEventListener('click', () => this.prevMedia());
        document.getElementById('media-next').addEventListener('click', () => this.nextMedia());

        // Fullscreen functionality
        document.getElementById('media-fullscreen').addEventListener('click', () => this.openFullscreen());
        document.getElementById('queue-image').addEventListener('click', () => this.openFullscreen());
        document.getElementById('fullscreen-close').addEventListener('click', () => this.closeFullscreen());
        document.getElementById('fullscreen-overlay').addEventListener('click', (e) => {
            if (e.target.id === 'fullscreen-overlay') this.closeFullscreen();
        });
        document.getElementById('fullscreen-prev').addEventListener('click', () => this.prevMedia());
        document.getElementById('fullscreen-next').addEventListener('click', () => this.nextMedia());

        // Keyboard navigation
        document.addEventListener('keydown', (e) => this.handleKeyboard(e));
    },

    /**
     * Handle keyboard navigation
     */
    handleKeyboard(e) {
        const isFullscreen = !document.getElementById('fullscreen-overlay').classList.contains('hidden');

        switch (e.key) {
            case 'ArrowLeft':
                if (isFullscreen) {
                    this.prevMedia();
                } else {
                    this.prev();
                }
                break;
            case 'ArrowRight':
                if (isFullscreen) {
                    this.nextMedia();
                } else {
                    this.next();
                }
                break;
            case 'd':
            case 'D':
                if (!isFullscreen) {
                    this.toggleDetails();
                }
                break;
            case 'Escape':
                if (isFullscreen) {
                    this.closeFullscreen();
                }
                break;
        }
    },

    /**
     * Go to previous game (with loop)
     */
    prev() {
        if (this.games.length === 0) return;
        this.hideDetails();
        this.currentIndex = (this.currentIndex - 1 + this.games.length) % this.games.length;
        this.render();
    },

    /**
     * Go to next game (with loop)
     */
    next() {
        if (this.games.length === 0) return;
        this.hideDetails();
        this.currentIndex = (this.currentIndex + 1) % this.games.length;
        this.render();
    },

    /**
     * Hide details panel
     */
    hideDetails() {
        if (this.detailsVisible) {
            this.detailsVisible = false;
            document.getElementById('queue-details-panel').classList.add('hidden');
            document.getElementById('queue-details-btn').classList.remove('hidden');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    },

    /**
     * Toggle details panel visibility
     */
    toggleDetails() {
        this.detailsVisible = !this.detailsVisible;
        const panel = document.getElementById('queue-details-panel');
        const btn = document.getElementById('queue-details-btn');

        if (this.detailsVisible) {
            panel.classList.remove('hidden');
            btn.classList.add('hidden');
            this.loadDescription();
        } else {
            panel.classList.add('hidden');
            btn.classList.remove('hidden');
        }
    },

    /**
     * Scroll thumbnails left or right
     */
    scrollThumbnails(direction) {
        const container = document.getElementById('queue-thumbnails');
        const scrollAmount = 240;
        container.scrollBy({ left: direction * scrollAmount, behavior: 'smooth' });
    },

    /**
     * Render the current game
     */
    async render() {
        const game = this.games[this.currentIndex];
        if (!game) return;

        // Update header
        document.getElementById('queue-game-title').textContent = game.title;
        document.getElementById('queue-current').textContent = this.currentIndex + 1;
        document.getElementById('queue-total').textContent = this.games.length;

        // Update sidebar
        document.getElementById('queue-capsule').src = App.getGameAssetPath(game.slug, 'header.jpg');
        document.getElementById('queue-description').textContent = game.shortDescription || '';
        document.getElementById('queue-developer').textContent = game.developer || 'Unknown';
        document.getElementById('queue-publisher').textContent = game.publisher || 'Unknown';

        // Update tags (show first 5 only)
        const tagsContainer = document.getElementById('queue-tags');
        tagsContainer.innerHTML = (game.tags || [])
            .slice(0, 5)
            .map(tag => `<span class="tag">${tag}</span>`)
            .join('');

        // Update wishlist button
        const wishlistBtn = document.getElementById('queue-wishlist-btn');
        if (game.wishlistUrl) {
            wishlistBtn.href = game.wishlistUrl;
            wishlistBtn.style.display = 'flex';
        } else {
            wishlistBtn.style.display = 'none';
        }

        // Load media items
        await this.loadMedia(game);

        // If details panel is visible, update the description
        if (this.detailsVisible) {
            this.loadDescription();
        }
    },

    /**
     * Load and render the Markdown description
     */
    async loadDescription() {
        const game = this.games[this.currentIndex];
        if (!game) return;

        const descriptionEl = document.getElementById('queue-full-description');

        try {
            const response = await fetch(App.getGameAssetPath(game.slug, 'description.md'));

            if (!response.ok) {
                descriptionEl.innerHTML = '<p>No description available.</p>';
                return;
            }

            let markdown = await response.text();

            // Configure marked
            if (typeof marked !== 'undefined') {
                marked.setOptions({
                    breaks: true,
                    gfm: true
                });

                // Process relative image paths for screenshots
                markdown = markdown.replace(
                    /!\[([^\]]*)\]\(screenshots\/([^)]+)\)/g,
                    `![$1](${App.getGameAssetPath(game.slug, 'screenshots/')}$2)`
                );

                // Process relative image paths for extras
                markdown = markdown.replace(
                    /!\[([^\]]*)\]\(extras\/([^)]+)\)/g,
                    `![$1](${App.getGameAssetPath(game.slug, 'extras/')}$2)`
                );

                // Convert video tags to placeholder before markdown parsing (trailers)
                markdown = markdown.replace(
                    /<video[^>]*src="trailers\/([^"]+)"[^>]*><\/video>/g,
                    `%%VIDEO_TRAILERS:$1%%`
                );

                // Convert video tags to placeholder before markdown parsing (extras)
                markdown = markdown.replace(
                    /<video[^>]*src="extras\/([^"]+)"[^>]*><\/video>/g,
                    `%%VIDEO_EXTRAS:$1%%`
                );

                let html = marked.parse(markdown);

                // Convert video placeholders back to actual video tags (trailers)
                html = html.replace(
                    /%%VIDEO_TRAILERS:([^%]+)%%/g,
                    `<video src="${App.getGameAssetPath(game.slug, 'trailers/')}$1" controls loop muted autoplay playsinline></video>`
                );

                // Convert video placeholders back to actual video tags (extras)
                html = html.replace(
                    /%%VIDEO_EXTRAS:([^%]+)%%/g,
                    `<video src="${App.getGameAssetPath(game.slug, 'extras/')}$1" controls loop muted autoplay playsinline></video>`
                );

                descriptionEl.innerHTML = html;
            } else {
                // Fallback if marked.js isn't loaded
                descriptionEl.innerHTML = `<pre>${markdown}</pre>`;
            }
        } catch (error) {
            console.error('Failed to load description:', error);
            descriptionEl.innerHTML = '<p>Failed to load description.</p>';
        }
    },

    /**
     * Load media items for the current game
     */
    async loadMedia(game) {
        this.mediaItems = [];
        this.currentMediaIndex = 0;

        // Try to load trailer
        const trailerPath = App.getGameAssetPath(game.slug, 'trailers/trailer.mp4');
        const hasTrailer = await this.checkFileExists(trailerPath);

        if (hasTrailer) {
            this.mediaItems.push({
                type: 'video',
                src: trailerPath,
                thumb: App.getGameAssetPath(game.slug, 'header.jpg')
            });
        }

        // Load screenshots (try up to 10)
        for (let i = 1; i <= 10; i++) {
            const screenshotPath = App.getGameAssetPath(game.slug, `screenshots/${i}.jpg`);
            const exists = await this.checkFileExists(screenshotPath);

            if (exists) {
                this.mediaItems.push({
                    type: 'image',
                    src: screenshotPath,
                    thumb: screenshotPath
                });
            } else {
                break;
            }
        }

        this.renderThumbnails();
        this.showMedia(0);
    },

    /**
     * Render thumbnail strip
     */
    renderThumbnails() {
        const container = document.getElementById('queue-thumbnails');

        container.innerHTML = this.mediaItems
            .map((item, index) => {
                const isVideo = item.type === 'video';
                const classes = `queue-thumb ${isVideo ? 'queue-thumb-video' : ''} ${index === 0 ? 'active' : ''}`;
                return `<div class="${classes}" data-index="${index}">
                    <img src="${item.thumb}" alt="${isVideo ? 'Trailer' : 'Screenshot ' + index}">
                </div>`;
            })
            .join('');

        // Add click listeners
        container.querySelectorAll('.queue-thumb').forEach(thumb => {
            thumb.addEventListener('click', () => {
                const index = parseInt(thumb.dataset.index, 10);
                this.showMedia(index);
            });
        });
    },

    /**
     * Show a specific media item in the main display
     */
    showMedia(index) {
        const item = this.mediaItems[index];
        if (!item) return;

        this.currentMediaIndex = index;

        const videoEl = document.getElementById('queue-video');
        const imageEl = document.getElementById('queue-image');

        const fullscreenBtn = document.getElementById('media-fullscreen');

        if (item.type === 'video') {
            imageEl.classList.add('hidden');
            videoEl.classList.remove('hidden');
            videoEl.src = item.src;
            videoEl.play().catch(() => {});
            fullscreenBtn.style.display = 'none';
        } else {
            videoEl.pause();
            videoEl.classList.add('hidden');
            imageEl.classList.remove('hidden');
            imageEl.src = item.src;
            fullscreenBtn.style.display = '';
        }

        // Update active thumbnail
        document.querySelectorAll('.queue-thumb').forEach((thumb, i) => {
            thumb.classList.toggle('active', i === index);
        });

        // Update fullscreen image if open
        const overlay = document.getElementById('fullscreen-overlay');
        if (!overlay.classList.contains('hidden') && item.type === 'image') {
            document.getElementById('fullscreen-image').src = item.src;
        }
    },

    /**
     * Go to previous media item
     */
    prevMedia() {
        if (this.mediaItems.length === 0) return;
        const newIndex = (this.currentMediaIndex - 1 + this.mediaItems.length) % this.mediaItems.length;
        this.showMedia(newIndex);
    },

    /**
     * Go to next media item
     */
    nextMedia() {
        if (this.mediaItems.length === 0) return;
        const newIndex = (this.currentMediaIndex + 1) % this.mediaItems.length;
        this.showMedia(newIndex);
    },

    /**
     * Open fullscreen overlay
     */
    openFullscreen() {
        const item = this.mediaItems[this.currentMediaIndex];
        if (!item || item.type !== 'image') return;

        const overlay = document.getElementById('fullscreen-overlay');
        const img = document.getElementById('fullscreen-image');
        img.src = item.src;
        overlay.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    },

    /**
     * Close fullscreen overlay
     */
    closeFullscreen() {
        const overlay = document.getElementById('fullscreen-overlay');
        overlay.classList.add('hidden');
        document.body.style.overflow = '';
    },

    /**
     * Check if a file exists via HEAD request
     */
    async checkFileExists(path) {
        try {
            const response = await fetch(path, { method: 'HEAD' });
            return response.ok;
        } catch {
            return false;
        }
    },

    /**
     * Show empty state when no games are loaded
     */
    showEmptyState() {
        document.getElementById('queue-game-title').textContent = 'No Games Found';
        document.getElementById('queue-description').textContent = 'Add games to the games folder and update games.json to get started.';
        document.getElementById('queue-tags').innerHTML = '';
        document.getElementById('queue-current').textContent = '0';
        document.getElementById('queue-total').textContent = '0';
        document.getElementById('queue-thumbnails').innerHTML = '';
    }
};
