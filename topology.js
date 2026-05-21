/**
 * Interactive SVG Topology Canvas Designer
 */

class TopologyCanvas {
    constructor(svgId, options = {}) {
        this.svg = document.getElementById(svgId);
        this.nodesGroup = document.getElementById('nodes-group');
        this.linksGroup = document.getElementById('links-group');
        
        this.nodes = [];
        this.links = [];
        
        this.selectedNodeId = null;
        this.selectedLinkId = null;
        
        // Highlight states (e.g. for warning or hover link pathways)
        this.highlightedNodes = new Map(); // id -> className
        this.highlightedLinks = new Map(); // id -> className
        
        this.onSelectionChange = options.onSelectionChange || (() => {});
        this.onDataChange = options.onDataChange || (() => {});

        this.draggedNode = null;
        this.dragOffset = { x: 0, y: 0 };

        // Zoom & Pan States
        this.zoom = 1;
        this.panX = 0;
        this.panY = 0;
        this.isPanning = false;
        this.panStart = { x: 0, y: 0 };
        this.originalPan = { x: 0, y: 0 };
        this.isLocked = false;

        this.initEvents();
    }

    // Set up global event listeners on SVG
    initEvents() {
        this.svg.addEventListener('mousedown', (e) => {
            if (e.target === this.svg || e.target.tagName === 'rect') {
                this.clearSelection();

                if (this.isLocked) return;

                // Start panning
                this.isPanning = true;
                this.panStart = { x: e.clientX, y: e.clientY };
                this.originalPan = { x: this.panX, y: this.panY };
                this.svg.style.cursor = 'grabbing';
            }
        });

        this.svg.addEventListener('mousemove', (e) => {
            if (this.isLocked) return;
            if (this.draggedNode) {
                const pt = this.getSVGCoords(e);
                this.draggedNode.x = pt.x - this.dragOffset.x;
                this.draggedNode.y = pt.y - this.dragOffset.y;
                this.render();
                this.onDataChange();
            } else if (this.isPanning) {
                const dx = e.clientX - this.panStart.x;
                const dy = e.clientY - this.panStart.y;
                this.panX = this.originalPan.x + dx;
                this.panY = this.originalPan.y + dy;
                this.applyViewportTransform();
            }
        });

        const stopDrag = () => {
            this.draggedNode = null;
            if (this.isPanning) {
                this.isPanning = false;
                this.svg.style.cursor = this.isLocked ? 'default' : 'grab';
            }
        };
        this.svg.addEventListener('mouseup', stopDrag);
        this.svg.addEventListener('mouseleave', stopDrag);

        // Mouse wheel zoom
        this.svg.addEventListener('wheel', (e) => {
            if (this.isLocked) return;
            e.preventDefault();
            const zoomFactor = 1.05;
            const rect = this.svg.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            // Viewport coords before zoom
            const viewX = (mouseX - this.panX) / this.zoom;
            const viewY = (mouseY - this.panY) / this.zoom;

            if (e.deltaY < 0) {
                this.zoom *= zoomFactor;
            } else {
                this.zoom /= zoomFactor;
            }

            this.zoom = Math.max(0.3, Math.min(3, this.zoom));

            // Adjust pan so mouse cursor remains in same spot relative to nodes
            this.panX = mouseX - viewX * this.zoom;
            this.panY = mouseY - viewY * this.zoom;

            this.applyViewportTransform();
        }, { passive: false });
    }

    // Transform client coordinates to SVG coordinates (taking zoom & pan into account)
    getSVGCoords(e) {
        const rect = this.svg.getBoundingClientRect();
        const screenX = e.clientX - rect.left;
        const screenY = e.clientY - rect.top;
        return {
            x: (screenX - this.panX) / this.zoom,
            y: (screenY - this.panY) / this.zoom
        };
    }

    applyViewportTransform() {
        const viewport = document.getElementById('viewport-group');
        if (viewport) {
            viewport.setAttribute('transform', `translate(${this.panX}, ${this.panY}) scale(${this.zoom})`);
        }
    }

    zoomIn() {
        if (this.isLocked) return;
        const rect = this.svg.getBoundingClientRect();
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const viewX = (centerX - this.panX) / this.zoom;
        const viewY = (centerY - this.panY) / this.zoom;

        this.zoom = Math.min(3, this.zoom * 1.2);
        this.panX = centerX - viewX * this.zoom;
        this.panY = centerY - viewY * this.zoom;
        this.applyViewportTransform();
    }

    zoomOut() {
        if (this.isLocked) return;
        const rect = this.svg.getBoundingClientRect();
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const viewX = (centerX - this.panX) / this.zoom;
        const viewY = (centerY - this.panY) / this.zoom;

        this.zoom = Math.max(0.3, this.zoom / 1.2);
        this.panX = centerX - viewX * this.zoom;
        this.panY = centerY - viewY * this.zoom;
        this.applyViewportTransform();
    }

    zoomReset() {
        if (this.isLocked) return;
        this.zoom = 1;
        this.panX = 0;
        this.panY = 0;
        this.applyViewportTransform();
    }

    setLocked(locked) {
        this.isLocked = !!locked;
        if (this.isLocked) {
            this.svg.classList.add('canvas-locked');
            this.svg.style.cursor = 'default';
        } else {
            this.svg.classList.remove('canvas-locked');
            this.svg.style.cursor = 'grab';
        }
    }

    // Load nodes and links
    setData(nodes, links) {
        this.nodes = JSON.parse(JSON.stringify(nodes));
        this.links = JSON.parse(JSON.stringify(links));
        this.clearSelection();
        this.render();
    }

    // Clear selected node/link
    clearSelection() {
        this.selectedNodeId = null;
        this.selectedLinkId = null;
        this.render();
        this.onSelectionChange();
    }

    // Add a new node to the canvas
    addNode(type) {
        if (this.isLocked) return;
        const count = this.nodes.filter(n => n.type === type).length;
        const rect = this.svg.getBoundingClientRect();
        const w = rect.width || 800;
        const h = rect.height || 500;
        
        let ip = "10.10.10.10";
        let name = "主机";
        let x = (w / 2 - this.panX) / this.zoom;
        let y = (h / 2 - this.panY) / this.zoom;

        if (type === 'attacker') {
            name = `攻击机 (Kali)`;
            ip = "192.168.120.5";
            x = (80 - this.panX) / this.zoom;
            y = (h / 2 - this.panY) / this.zoom;
        } else if (type === 'vps') {
            name = `VPS_${count + 1}`;
            ip = "120.45.67.89";
            x = (240 - this.panX) / this.zoom;
            y = (h / 2 - 50 + (count * 100) - this.panY) / this.zoom;
        } else if (type === 'pivot') {
            name = `跳板机_${count + 1}`;
            ip = "10.10.10.22";
            x = (420 - this.panX) / this.zoom;
            y = (h / 2 - 50 + (count * 100) - this.panY) / this.zoom;
        } else if (type === 'target') {
            name = `目标主机_${count + 1}`;
            ip = "172.16.5.30";
            x = (600 - this.panX) / this.zoom;
            y = (h / 2 - 50 + (count * 100) - this.panY) / this.zoom;
        }

        // Adjust position randomly slightly if overlap
        while (this.nodes.some(n => Math.abs(n.x - x) < 30 && Math.abs(n.y - y) < 30)) {
            x += 40;
            y += 40;
        }

        const newNode = {
            id: `n_${Date.now()}_${Math.floor(Math.random()*1000)}`,
            name,
            type,
            ip,
            ip2: type === 'pivot' ? '172.16.5.10' : '',
            os: 'linux',
            desc: '',
            x,
            y
        };

        this.nodes.push(newNode);
        this.selectedNodeId = newNode.id;
        this.selectedLinkId = null;
        
        this.render();
        this.onSelectionChange();
        this.onDataChange();
    }

    // Delete selected node and all tunnels connected to it
    deleteNode(nodeId) {
        if (this.isLocked) return;
        this.nodes = this.nodes.filter(n => n.id !== nodeId);
        this.links = this.links.filter(l => l.source !== nodeId && l.target !== nodeId);
        this.clearSelection();
        this.onDataChange();
    }

    // Delete a specific tunnel
    deleteLink(linkId) {
        if (this.isLocked) return;
        this.links = this.links.filter(l => l.id !== linkId);
        this.clearSelection();
        this.onDataChange();
    }

    // Create a tunnel link between two nodes
    addLink(sourceId, targetId) {
        if (this.isLocked) return;
        if (sourceId === targetId) return;
        
        // Prevent duplicate link in the same direction
        const exists = this.links.some(l => l.source === sourceId && l.target === targetId);
        if (exists) return;

        const newLink = {
            id: `l_${Date.now()}`,
            source: sourceId,
            target: targetId,
            tool: 'chisel',
            mode: 'reverse-socks5',
            localPort: 1080 + this.links.length,
            remotePort: 8080 + this.links.length,
            webshellUrl: ''
        };

        this.links.push(newLink);
        this.selectedLinkId = newLink.id;
        this.selectedNodeId = null;

        this.render();
        this.onSelectionChange();
        this.onDataChange();
    }

    // Render nodes and links in the SVG group
    render() {
        // 1. Render links
        this.linksGroup.innerHTML = '';
        this.links.forEach(link => {
            const sourceNode = this.nodes.find(n => n.id === link.source);
            const targetNode = this.nodes.find(n => n.id === link.target);
            if (!sourceNode || !targetNode) return;

            const isSelected = link.id === this.selectedLinkId;

            // Draw line
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            
            // Calculate direction and draw straight line path
            const d = `M ${sourceNode.x} ${sourceNode.y} L ${targetNode.x} ${targetNode.y}`;
            path.setAttribute('d', d);
            
            // Build dynamic classes
            let linkClasses = ['topology-link', 'flow-active'];
            if (isSelected) linkClasses.push('selected');
            if (this.highlightedLinks.has(link.id)) {
                linkClasses.push(this.highlightedLinks.get(link.id));
            }
            path.setAttribute('class', linkClasses.join(' '));
            
            if (isSelected || (this.highlightedLinks.has(link.id) && this.highlightedLinks.get(link.id) === 'highlighted')) {
                path.setAttribute('marker-end', 'url(#arrow-selected)');
            } else {
                path.setAttribute('marker-end', 'url(#arrow)');
            }
            
            path.setAttribute('style', `stroke: ${isSelected ? 'var(--color-primary)' : 'rgba(255,255,255,0.2)'}`);
            this.linksGroup.appendChild(path);

            // Invisible thick path for easier selection
            const touchPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            touchPath.setAttribute('d', d);
            touchPath.setAttribute('class', 'topology-link-bg');
            touchPath.addEventListener('mousedown', (e) => {
                e.stopPropagation();
                this.selectedLinkId = link.id;
                this.selectedNodeId = null;
                this.render();
                this.onSelectionChange();
            });
            this.linksGroup.appendChild(touchPath);

            // Text Label in the middle of link
            const midX = (sourceNode.x + targetNode.x) / 2;
            const midY = (sourceNode.y + targetNode.y) / 2 - 10;
            const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            text.setAttribute('x', midX);
            text.setAttribute('y', midY);
            text.setAttribute('text-anchor', 'middle');
            text.setAttribute('class', 'link-label-text');
            
            const isHighlighted = this.highlightedLinks.has(link.id);
            const isDanger = isHighlighted && this.highlightedLinks.get(link.id) === 'highlighted-danger';
            text.setAttribute('fill', isDanger ? 'var(--color-danger)' : (isSelected || isHighlighted ? 'var(--color-primary)' : 'var(--color-accent)'));
            
            let label = `${link.tool.toUpperCase()}`;
            if (link.tool === 'neoreg') {
                label = 'Neo-reGeorg (WebShell)';
            } else {
                label += ` (${link.mode === 'reverse-socks5' ? 'R:' : ''}${link.localPort})`;
            }
            text.textContent = label;
            this.linksGroup.appendChild(text);
        });

        // 2. Render nodes
        this.nodesGroup.innerHTML = '';
        this.nodes.forEach(node => {
            const isSelected = node.id === this.selectedNodeId;
            const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            group.setAttribute('transform', `translate(${node.x}, ${node.y})`);
            
            let nodeColor = 'var(--color-text-muted)';
            let iconText = 'H';
            if (node.type === 'attacker') {
                nodeColor = 'var(--color-attacker)';
                iconText = 'A';
            } else if (node.type === 'vps') {
                nodeColor = 'var(--color-vps)';
                iconText = 'V';
            } else if (node.type === 'pivot') {
                nodeColor = 'var(--color-pivot)';
                iconText = 'P';
            } else if (node.type === 'target') {
                nodeColor = 'var(--color-target)';
                iconText = 'T';
            }

            // Build classes including highlights
            let nodeClasses = ['node-group'];
            if (isSelected) nodeClasses.push('selected');
            if (this.highlightedNodes.has(node.id)) {
                nodeClasses.push(this.highlightedNodes.get(node.id));
            }
            group.setAttribute('class', nodeClasses.join(' '));
            group.setAttribute('style', `--glow-color: ${nodeColor}`);

            // Outer ring glow circle
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('r', '22');
            circle.setAttribute('class', 'node-circle');
            circle.setAttribute('fill', 'var(--color-bg-darkest)');
            circle.setAttribute('stroke', nodeColor);
            circle.setAttribute('stroke-width', isSelected ? '3' : '2');
            circle.setAttribute('filter', 'url(#glow-node)');
            group.appendChild(circle);

            // Icon Letter
            const textIcon = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            textIcon.setAttribute('dy', '5');
            textIcon.setAttribute('text-anchor', 'middle');
            textIcon.setAttribute('fill', nodeColor);
            textIcon.setAttribute('style', 'font-size: 15px; font-weight: 800; font-family: var(--font-sans); pointer-events: none;');
            textIcon.textContent = iconText;
            group.appendChild(textIcon);

            // Label Name (below the node)
            const textName = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            textName.setAttribute('y', '38');
            textName.setAttribute('text-anchor', 'middle');
            textName.setAttribute('class', 'node-text');
            textName.textContent = node.name;
            group.appendChild(textName);

            // IP Label
            const textIP = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            textIP.setAttribute('y', '50');
            textIP.setAttribute('text-anchor', 'middle');
            textIP.setAttribute('class', 'node-ip-text');
            let displayIP = node.ip;
            if (node.ip2) {
                displayIP += ` / ${node.ip2}`;
            }
            textIP.textContent = displayIP;
            group.appendChild(textIP);

            // Event handler for selection
            circle.addEventListener('mousedown', (e) => {
                e.stopPropagation();
                this.selectedNodeId = node.id;
                this.selectedLinkId = null;
                
                if (!this.isLocked) {
                    // Drag trigger setup
                    this.draggedNode = node;
                    const pt = this.getSVGCoords(e);
                    this.dragOffset.x = pt.x - node.x;
                    this.dragOffset.y = pt.y - node.y;
                }

                this.render();
                this.onSelectionChange();
            });

            this.nodesGroup.appendChild(group);
        });
    }

    // Highlighting helpers for interaction and warnings
    highlightNode(nodeId, type = 'highlighted') {
        this.highlightedNodes.set(nodeId, type);
        this.render();
    }

    highlightLink(linkId, type = 'highlighted') {
        this.highlightedLinks.set(linkId, type);
        this.render();
    }

    clearHighlights() {
        this.highlightedNodes.clear();
        this.highlightedLinks.clear();
        this.render();
    }

    // Export SVG topology to a local PNG file
    exportPNG() {
        // Clone the SVG element
        const svgClone = this.svg.cloneNode(true);
        
        // Find the bounding box or size of the SVG
        const rect = this.svg.getBoundingClientRect();
        const width = rect.width || 800;
        const height = rect.height || 500;
        const dpi = 2; // High-DPI scale factor for crisp text and lines

        // Set dimensions explicitly on the clone with viewBox
        svgClone.setAttribute('viewBox', `0 0 ${width} ${height}`);
        svgClone.setAttribute('width', width * dpi);
        svgClone.setAttribute('height', height * dpi);

        // Add a solid dark background rect to the clone so it doesn't download transparent
        const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        bgRect.setAttribute('width', '100%');
        bgRect.setAttribute('height', '100%');
        bgRect.setAttribute('fill', '#070a13'); // Matches var(--color-bg-darkest)
        svgClone.insertBefore(bgRect, svgClone.firstChild);

        // Add embedded styles for fonts and animations to render correctly inside canvas image
        const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
        style.textContent = `
            :root {
                --color-bg-darkest: #070a13;
                --color-text-muted: #8b9bb4;
                --color-primary: #00f2fe;
                --color-accent: #a18cd1;
                --color-attacker: #00e676;
                --color-vps: #2979ff;
                --color-pivot: #ffb300;
                --color-target: #f50057;
                --color-danger: #ff4b5c;
                --font-sans: 'Outfit', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                --font-mono: 'Fira Code', monospace;
            }
            .node-text { font-family: var(--font-sans), sans-serif; font-size: 11px; font-weight: 600; fill: #ffffff; }
            .node-ip-text { font-family: var(--font-mono), monospace; font-size: 9px; fill: #8b9bb4; }
            .link-label-text { font-family: var(--font-mono), monospace; font-size: 9px; font-weight: bold; }
            .topology-link { fill: none; stroke-width: 3px; stroke: rgba(255,255,255,0.2); }
            .topology-link.selected { stroke: #00f2fe; stroke-width: 5px; }
            .topology-link.highlighted { stroke: #00f2fe; }
            .topology-link.highlighted-danger { stroke: #ff4b5c; }
            .node-circle { transition: r 0.2s ease, fill 0.2s ease; }
            .node-group.selected .node-circle { stroke: #ffffff; stroke-width: 3px; r: 26; }
            .node-group.highlighted .node-circle { stroke: #00f2fe; }
            .node-group.highlighted-danger .node-circle { stroke: #ff4b5c; }
        `;
        svgClone.appendChild(style);

        // Serialize the SVG to XML
        const serializer = new XMLSerializer();
        const svgString = serializer.serializeToString(svgClone);
        
        // Create a blob URL
        const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
        const URL = window.URL || window.webkitURL || window;
        const blobURL = URL.createObjectURL(svgBlob);
        
        const image = new Image();
        image.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = width * dpi;
            canvas.height = height * dpi;
            const context = canvas.getContext('2d');
            
            // Draw background and then draw image
            context.fillStyle = '#070a13'; // Matches --color-bg-darkest
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(image, 0, 0, canvas.width, canvas.height);
            
            // Generate PNG data URI
            try {
                const pngData = canvas.toDataURL('image/png');
                const downloadLink = document.createElement('a');
                downloadLink.href = pngData;
                downloadLink.download = `proxy-topology-${Date.now()}.png`;
                document.body.appendChild(downloadLink);
                downloadLink.click();
                document.body.removeChild(downloadLink);
            } catch (err) {
                console.error('Canvas serialization failed', err);
                alert('由于浏览器安全限制，无法导出 PNG。你可以通过直接截图来保存拓扑图。');
            }
            
            URL.revokeObjectURL(blobURL);
        };
        image.onerror = (err) => {
            console.error('Image rendering failed', err);
            alert('图片导出失败，请检查浏览器兼容设置。');
            URL.revokeObjectURL(blobURL);
        };
        image.src = blobURL;
    }
}

// Export for app.js usage
window.TopologyCanvas = TopologyCanvas;
