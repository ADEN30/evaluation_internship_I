document.addEventListener('DOMContentLoaded', function() {
    const branchNodes = document.querySelectorAll('.branch-node');
    const branches = document.querySelectorAll('.branch');
    const container = document.querySelector('.container');
    const diveLevel = document.getElementById('dive-level');
    const diveTitle = document.getElementById('dive-title');
    const diveBody = document.getElementById('dive-body');
    const diveBack = document.getElementById('dive-back');

    let isDiving = false;

    drawConnections();

    // Clic sur un branch node -> effet de plongee
    branchNodes.forEach(node => {
        node.addEventListener('click', function() {
            if (isDiving) return;
            isDiving = true;

            const branch = this.closest('.branch');
            const branchName = branch.dataset.branch;
            const content = document.getElementById(`content-${branchName}`);

            // Recuperer la position du node relative au container
            const rect = this.getBoundingClientRect();
            const containerRect = container.getBoundingClientRect();
            const originX = rect.left + rect.width / 2 - containerRect.left;
            const originY = rect.top + rect.height / 2 - containerRect.top;
            container.style.transformOrigin = `${originX}px ${originY}px`;

            // Activer le node visuellement
            this.classList.add('active');
            updateConnections();

            // Extraire titre et contenu
            const icon = this.querySelector('.node-icon').textContent;
            const card = content.querySelector('.content-card');
            const subMindmap = content.querySelector('.sub-mindmap-layout');

            if (card) {
                const header = card.querySelector('.card-header');
                diveTitle.textContent = `${icon}  ${header ? header.querySelector('h3').textContent : branchName}`;
            } else {
                // Sub-mindmap : titre depuis le node label
                const label = this.querySelector('span:not(.node-icon):not(.expand-icon)');
                diveTitle.textContent = `${icon}  ${label ? label.textContent : branchName}`;
            }
            diveBody.innerHTML = content.innerHTML;

            // Phase 1: Plongee - le container zoome vers le node
            container.classList.add('diving');

            // Phase 2: Le dive-level apparait (avec delai CSS)
            setTimeout(() => {
                diveLevel.classList.add('active');
                bindLightbox();
            }, 300);
        });
    });

    // Lightbox : clic sur une image dans le dive -> zoom plein ecran
    function bindLightbox() {
        const imgs = diveBody.querySelectorAll('.sub-feature-img');
        imgs.forEach(img => {
            img.addEventListener('click', function() {
                const lb = document.createElement('div');
                lb.className = 'img-lightbox';
                const fullImg = document.createElement('img');
                fullImg.src = this.src;
                fullImg.alt = this.alt;
                lb.appendChild(fullImg);
                document.body.appendChild(lb);

                // Forcer reflow puis activer
                void lb.offsetHeight;
                lb.classList.add('active');

                // Fermer au clic
                lb.addEventListener('click', function() {
                    lb.classList.remove('active');
                    setTimeout(() => lb.remove(), 300);
                });
            });
        });
    }

    // Bouton retour -> effet de remontee
    diveBack.addEventListener('click', surfaceBack);

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            // Fermer lightbox en priorite si ouverte
            const lb = document.querySelector('.img-lightbox');
            if (lb) {
                lb.classList.remove('active');
                setTimeout(() => lb.remove(), 300);
                return;
            }
            if (isDiving) {
                surfaceBack();
            }
        }
    });

    function surfaceBack() {
        if (!isDiving) return;

        // Phase 1: Le dive-level se "re-zoome" (on s'eloigne)
        diveLevel.classList.add('closing');
        diveLevel.classList.remove('active');

        // Phase 2: Le container revient de loin
        setTimeout(() => {
            // Preparer le container a l'etat "loin" sans transition
            container.classList.remove('diving');
            container.classList.add('surfacing');

            // Forcer un reflow pour que le navigateur prenne en compte l'etat initial
            void container.offsetHeight;

            // Animer le retour
            container.classList.add('arrived');
        }, 350);

        // Nettoyage final
        setTimeout(() => {
            diveLevel.classList.remove('closing');
            container.classList.remove('surfacing', 'arrived');
            container.style.transformOrigin = '';

            // Reset des nodes actifs
            branchNodes.forEach(n => n.classList.remove('active'));
            updateConnections();

            // Vider le contenu du dive
            diveTitle.textContent = '';
            diveBody.innerHTML = '';

            isDiving = false;
        }, 950);
    }

    // --- SVG Connections ---

    function drawConnections() {
        const svg = document.getElementById('connections');
        const central = document.getElementById('central');
        const centralRect = central.getBoundingClientRect();
        const containerRect = document.querySelector('.mindmap-container').getBoundingClientRect();

        const centerX = centralRect.left + centralRect.width / 2 - containerRect.left;
        const centerY = centralRect.top + centralRect.height / 2 - containerRect.top;

        svg.innerHTML = '';

        branches.forEach(branch => {
            const node = branch.querySelector('.branch-node');
            const nodeRect = node.getBoundingClientRect();

            const nodeX = nodeRect.left + nodeRect.width / 2 - containerRect.left;
            const nodeY = nodeRect.top + nodeRect.height / 2 - containerRect.top;

            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');

            const midX = (centerX + nodeX) / 2;
            const midY = (centerY + nodeY) / 2;

            let cpX, cpY;
            if (Math.abs(nodeX - centerX) > Math.abs(nodeY - centerY)) {
                cpX = midX;
                cpY = centerY;
            } else {
                cpX = centerX;
                cpY = midY;
            }

            const d = `M ${centerX} ${centerY} Q ${cpX} ${cpY} ${nodeX} ${nodeY}`;
            path.setAttribute('d', d);
            path.classList.add('connection-line');
            path.dataset.branch = branch.dataset.branch;

            svg.appendChild(path);
        });
    }

    function updateConnections() {
        const lines = document.querySelectorAll('.connection-line');
        lines.forEach(line => {
            const branchName = line.dataset.branch;
            const node = document.querySelector(`[data-branch="${branchName}"] .branch-node`);
            if (node.classList.contains('active')) {
                line.classList.add('active');
            } else {
                line.classList.remove('active');
            }
        });
    }

    let resizeTimeout;
    window.addEventListener('resize', function() {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            drawConnections();
            updateConnections();
        }, 100);
    });

    // Hover sur les lignes de connexion
    branches.forEach(branch => {
        const node = branch.querySelector('.branch-node');
        const branchName = branch.dataset.branch;

        node.addEventListener('mouseenter', function() {
            const line = document.querySelector(`.connection-line[data-branch="${branchName}"]`);
            if (line && !this.classList.contains('active')) {
                line.style.opacity = '0.7';
                line.style.strokeWidth = '2.5';
            }
        });

        node.addEventListener('mouseleave', function() {
            const line = document.querySelector(`.connection-line[data-branch="${branchName}"]`);
            if (line && !this.classList.contains('active')) {
                line.style.opacity = '';
                line.style.strokeWidth = '';
            }
        });
    });
});
