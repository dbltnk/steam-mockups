/**
 * Steam Mockup SPA - Main Application
 * Handles game loading
 */

const App = {
    games: [],

    /**
     * Initialize the application
     */
    async init() {
        await this.loadGames();
        Discovery.init(this.games);
    },

    /**
     * Load all games from games.json
     */
    async loadGames() {
        try {
            const response = await fetch('games/games.json');
            const gameSlugs = await response.json();

            // Load each game's config in parallel
            const gamePromises = gameSlugs.map(async (slug) => {
                try {
                    const configResponse = await fetch(`games/${slug}/config.json`);
                    const config = await configResponse.json();
                    return { slug, ...config };
                } catch (error) {
                    console.error(`Failed to load game: ${slug}`, error);
                    return null;
                }
            });

            const games = await Promise.all(gamePromises);
            this.games = games.filter(game => game !== null);

            console.log(`Loaded ${this.games.length} games`);
        } catch (error) {
            console.error('Failed to load games.json', error);
            this.games = [];
        }
    },

    /**
     * Get the path to a game's assets
     */
    getGameAssetPath(slug, asset) {
        return `games/${slug}/${asset}`;
    }
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
