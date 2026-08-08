document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('searchInput');
    const resultsContainer = document.getElementById('resultsContainer');
    const stats = document.getElementById('stats');
    const loading = document.getElementById('loading');
    const emptyState = document.getElementById('emptyState');
    
    let debounceTimer;

    searchInput.addEventListener('input', (e) => {
        const query = e.target.value;
        
        clearTimeout(debounceTimer);
        
        if (query.trim().length === 0) {
            clearResults();
            return;
        }

        // Show loading state, hide empty state
        loading.classList.remove('hidden');
        emptyState.classList.add('hidden');
        
        // Debounce for 150ms to avoid overwhelming the server while typing
        debounceTimer = setTimeout(() => {
            performSearch(query);
        }, 150);
    });

    async function performSearch(query) {
        try {
            const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
            const data = await response.json();
            
            renderResults(data.results, data.time, data.count);
        } catch (error) {
            console.error('Error en búsqueda:', error);
            stats.classList.remove('hidden');
            stats.textContent = 'Error en búsqueda';
            loading.classList.add('hidden');
        }
    }

    function renderResults(results, timeMs, count) {
        loading.classList.add('hidden');
        resultsContainer.innerHTML = '';
        
        if (!results || results.length === 0) {
            stats.classList.remove('hidden');
            stats.textContent = '0 encontrados';
            resultsContainer.innerHTML = `
                <div class="empty-state" style="padding: 2rem;">
                    <p>No se encontraron coincidencias.</p>
                </div>
            `;
            return;
        }

        // Update stats
        stats.classList.remove('hidden');
        stats.textContent = `${count} result${count !== 1 ? 's' : ''} en ${timeMs}ms`;

        // Render cards
        results.forEach((result, index) => {
            const card = document.createElement('div');
            card.className = 'result-card';
            // Stagger animation
            card.style.animationDelay = `${index * 0.05}s`;
            
            // FTS5 snippet() returns HTML with <b> tags matching our highlight config
            // If highlight_title is null (which means it couldn't find a snippet or there wasn't a match),
            // we just show the original title.
            const titleHtml = result.highlight_title || result.title;
            const contentHtml = result.highlight_content || '...';
            
            card.innerHTML = `
                <h3 class="result-title">${titleHtml}</h3>
                <p class="result-snippet">${contentHtml}</p>
            `;
            
            resultsContainer.appendChild(card);
        });
    }

    function clearResults() {
        resultsContainer.innerHTML = '';
        stats.classList.add('hidden');
        loading.classList.add('hidden');
        emptyState.classList.remove('hidden');
    }
    
    // Focus search input on load
    searchInput.focus();
});
