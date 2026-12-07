(function() {
    'use strict';
    
    // Function to correct URLs by removing /en/ segment
    function correctUrl(url) {
        // Check if URL contains the incorrect /en/ pattern
        const patterns = [
            /\/en\/prod/gi,
            /\/en\/collections/gi,
            /\/en\/pages/gi,
            /\/en\/blogs/gi
        ];
        
        let correctedUrl = url;
        
        patterns.forEach(pattern => {
            if (pattern.test(correctedUrl)) {
                correctedUrl = correctedUrl.replace(pattern, (match) => {
                    return match.replace('/en/', '/');
                });
            }
        });
        
        return correctedUrl;
    }
    
    // Function to redirect if current URL needs correction
    function checkAndCorrectCurrentUrl() {
        const currentUrl = window.location.href;
        const correctedUrl = correctUrl(currentUrl);
        
        if (currentUrl !== correctedUrl) {
            // Redirect to corrected URL
            window.location.replace(correctedUrl);
        }
    }
    
    // Function to correct all links on the page
    function correctAllLinks() {
        const links = document.querySelectorAll('a[href]');
        
        links.forEach(link => {
            const originalHref = link.getAttribute('href');
            const correctedHref = correctUrl(originalHref);
            
            if (originalHref !== correctedHref) {
                link.setAttribute('href', correctedHref);
            }
        });
    }
    
    // Run when DOM is loaded
    document.addEventListener('DOMContentLoaded', function() {
        // Check and correct current URL
        checkAndCorrectCurrentUrl();
        
        // Correct all existing links
        correctAllLinks();
        
        // Set up observer for dynamically added links
        const observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                mutation.addedNodes.forEach(function(node) {
                    if (node.nodeType === 1) { // Element node
                        // Check if the added node is a link
                        if (node.tagName === 'A' && node.hasAttribute('href')) {
                            const href = node.getAttribute('href');
                            const correctedHref = correctUrl(href);
                            if (href !== correctedHref) {
                                node.setAttribute('href', correctedHref);
                            }
                        }
                        
                        // Check for links within the added node
                        const links = node.querySelectorAll('a[href]');
                        links.forEach(link => {
                            const href = link.getAttribute('href');
                            const correctedHref = correctUrl(href);
                            if (href !== correctedHref) {
                                link.setAttribute('href', correctedHref);
                            }
                        });
                    }
                });
            });
        });
        
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    });
})();
