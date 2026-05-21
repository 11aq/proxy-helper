/**
 * Main Application Orchestrator
 */

document.addEventListener('DOMContentLoaded', () => {
    let currentConflicts = [];

    // Initialize Canvas
    const canvas = new TopologyCanvas('topology-svg', {
        onSelectionChange: handleSelectionChange,
        onDataChange: handleDataChange
    });

    const btnExportPng = document.getElementById('btn-export-png');
    if (btnExportPng) {
        btnExportPng.addEventListener('click', () => {
            canvas.exportPNG();
        });
    }

    // Preset Scenarios Data
    const Scenarios = {
        'custom': { nodes: [], links: [] },
        
        'vps-socks5': {
            nodes: [
                { id: 'n_atk', name: '攻击机 (Kali)', type: 'attacker', ip: '192.168.120.5', ip2: '', os: 'linux', desc: '红队本地控端', x: 80, y: 200 },
                { id: 'n_vps', name: '公网 VPS', type: 'vps', ip: '120.45.67.89', ip2: '', os: 'linux', desc: '公网流量中转站', x: 280, y: 200 },
                { id: 'n_pivot', name: 'Web 跳板机', type: 'pivot', ip: '10.10.10.22', ip2: '172.16.5.10', os: 'linux', desc: '双网卡已控Web主机', x: 480, y: 200 }
            ],
            links: [
                { id: 'l_1', source: 'n_pivot', target: 'n_vps', tool: 'chisel', mode: 'reverse-socks5', localPort: 1080, remotePort: 8080, webshellUrl: '' }
            ]
        },
        
        'frp-reverse': {
            nodes: [
                { id: 'n_atk', name: '攻击机 (Kali)', type: 'attacker', ip: '192.168.120.5', ip2: '', os: 'linux', desc: '红队本地', x: 80, y: 200 },
                { id: 'n_vps', name: '公网 VPS', type: 'vps', ip: '47.92.110.12', ip2: '', os: 'linux', desc: 'FRP 服务端运行机器', x: 280, y: 200 },
                { id: 'n_pivot', name: '内网应用服务器', type: 'pivot', ip: '10.10.20.15', ip2: '192.168.3.10', os: 'windows', desc: '已获Shell，无公网IP，出网受限', x: 480, y: 200 }
            ],
            links: [
                { id: 'l_1', source: 'n_pivot', target: 'n_vps', tool: 'frp', mode: 'reverse-socks5', localPort: 1080, remotePort: 7000, webshellUrl: '' }
            ]
        },
        
        'chisel-chain': {
            nodes: [
                { id: 'n_atk', name: '攻击机 (Kali)', type: 'attacker', ip: '192.168.120.5', ip2: '', os: 'linux', desc: '红队', x: 80, y: 200 },
                { id: 'n_vps', name: '公网 VPS', type: 'vps', ip: '120.45.67.89', ip2: '', os: 'linux', desc: '第一级跳板中转', x: 260, y: 200 },
                { id: 'n_pivot1', name: '边界Web服务器', type: 'pivot', ip: '10.10.10.8', ip2: '172.16.1.5', os: 'linux', desc: '已拿到 Webshell，通内网A区', x: 440, y: 200 },
                { id: 'n_pivot2', name: '内网域控主机', type: 'pivot', ip: '172.16.1.10', ip2: '192.168.100.20', os: 'windows', desc: '通内网核心B区', x: 620, y: 200 }
            ],
            links: [
                { id: 'l_1', source: 'n_pivot1', target: 'n_vps', tool: 'chisel', mode: 'reverse-socks5', localPort: 1080, remotePort: 8080, webshellUrl: '' },
                { id: 'l_2', source: 'n_pivot2', target: 'n_pivot1', tool: 'chisel', mode: 'forward-socks5', localPort: 1081, remotePort: 8081, webshellUrl: '' }
            ]
        },

        'neoreg-webshell': {
            nodes: [
                { id: 'n_atk', name: '攻击机 (Kali)', type: 'attacker', ip: '192.168.120.5', ip2: '', os: 'linux', desc: '红队本地', x: 100, y: 200 },
                { id: 'n_pivot', name: '边界 IIS 服务器', type: 'pivot', ip: '10.10.50.40', ip2: '192.168.10.5', os: 'windows', desc: '网站仅开放80/443端口，不提供任何反弹入站', x: 400, y: 200 }
            ],
            links: [
                { id: 'l_1', source: 'n_atk', target: 'n_pivot', tool: 'neoreg', mode: 'forward-socks5', localPort: 1080, remotePort: 80, webshellUrl: 'http://10.10.50.40:80/tunnel.aspx' }
            ]
        },

        'gost-chain': {
            nodes: [
                { id: 'n_atk', name: '攻击机 (Kali)', type: 'attacker', ip: '192.168.120.5', ip2: '', os: 'linux', desc: '红队', x: 80, y: 200 },
                { id: 'n_vps', name: '公网 VPS', type: 'vps', ip: '120.45.67.89', ip2: '', os: 'linux', desc: '公网转发', x: 280, y: 200 },
                { id: 'n_pivot', name: '受控 Linux 跳板机', type: 'pivot', ip: '10.10.10.18', ip2: '172.16.80.3', os: 'linux', desc: '快速建立加密的逆向隧道', x: 480, y: 200 }
            ],
            links: [
                { id: 'l_1', source: 'n_pivot', target: 'n_vps', tool: 'gost', mode: 'reverse-socks5', localPort: 1080, remotePort: 8080, webshellUrl: '' }
            ]
        }
    };

    // UI Elements
    const tabBtns = document.querySelectorAll('.tab-nav .tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    const scenarioSelect = document.getElementById('scenario-select');
    const btnReset = document.getElementById('btn-reset');

    const btnAddAttacker = document.getElementById('add-attacker');
    const btnAddVps = document.getElementById('add-vps');
    const btnAddPivot = document.getElementById('add-pivot');
    const btnAddTarget = document.getElementById('add-target');

    // Forms
    const nodeConfigPanel = document.getElementById('node-config-panel');
    const tunnelConfigPanel = document.getElementById('tunnel-config-panel');
    
    const nodeForm = document.getElementById('node-form');
    const tunnelForm = document.getElementById('tunnel-form');

    // Form inputs: Node
    const inputNodeName = document.getElementById('node-name');
    const inputNodeIP = document.getElementById('node-ip');
    const inputNodeIP2 = document.getElementById('node-ip2');
    const inputNodeDesc = document.getElementById('node-desc');
    const inputNodeOS = document.getElementsByName('node-os');
    const selectLinkTarget = document.getElementById('link-target-select');
    const btnCreateLink = document.getElementById('btn-create-link');
    const btnDeleteNode = document.getElementById('btn-delete-node');

    // Form inputs: Tunnel
    const selectTunnelTool = document.getElementById('tunnel-tool');
    const selectTunnelMode = document.getElementById('tunnel-mode');
    const inputTunnelLocalPort = document.getElementById('tunnel-local-port');
    const inputTunnelRemotePort = document.getElementById('tunnel-remote-port');
    const inputWebshellUrl = document.getElementById('webshell-url');
    const remotePortWrapper = document.getElementById('remote-port-wrapper');
    const webshellUrlWrapper = document.getElementById('webshell-url-wrapper');
    const btnDeleteLink = document.getElementById('btn-delete-link');

    // Outputs
    const instructionsContainer = document.getElementById('instructions-container');
    const btnCopyAll = document.getElementById('btn-copy-all');

    // --- Tab Switch Logic ---
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.getAttribute('data-tab');
            
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById(targetTab).classList.add('active');
        });
    });

    // --- Canvas Controls ---
    btnAddAttacker.addEventListener('click', () => canvas.addNode('attacker'));
    btnAddVps.addEventListener('click', () => canvas.addNode('vps'));
    btnAddPivot.addEventListener('click', () => canvas.addNode('pivot'));
    btnAddTarget.addEventListener('click', () => canvas.addNode('target'));

    btnReset.addEventListener('click', () => {
        if (canvas.isLocked) return;
        if (confirm('确认清空画布吗？当前设计的拓扑将会丢失。')) {
            loadScenario('custom');
            scenarioSelect.value = 'custom';
        }
    });

    // --- Sidebar and Zoom Controls Binding ---
    const btnToggleSidebar = document.getElementById('btn-toggle-sidebar');
    const workspace = document.querySelector('.workspace');
    if (btnToggleSidebar && workspace) {
        btnToggleSidebar.addEventListener('click', () => {
            const isCollapsed = workspace.classList.toggle('sidebar-collapsed');
            const spanText = btnToggleSidebar.querySelector('span');
            if (spanText) {
                spanText.textContent = isCollapsed ? '展开侧栏' : '收起侧栏';
            }
        });
    }

    const btnZoomIn = document.getElementById('btn-zoom-in');
    const btnZoomOut = document.getElementById('btn-zoom-out');
    const btnZoomReset = document.getElementById('btn-zoom-reset');

    if (btnZoomIn) {
        btnZoomIn.addEventListener('click', () => canvas.zoomIn());
    }
    if (btnZoomOut) {
        btnZoomOut.addEventListener('click', () => canvas.zoomOut());
    }
    if (btnZoomReset) {
        btnZoomReset.addEventListener('click', () => canvas.zoomReset());
    }

    const btnLockCanvas = document.getElementById('btn-lock-canvas');
    if (btnLockCanvas) {
        btnLockCanvas.addEventListener('click', () => {
            const willLock = !canvas.isLocked;
            canvas.setLocked(willLock);
            
            const spanText = btnLockCanvas.querySelector('span');
            const lockIcon = document.getElementById('lock-icon');
            
            if (willLock) {
                btnLockCanvas.classList.add('active');
                if (spanText) spanText.textContent = '解锁画布';
                if (lockIcon) {
                    lockIcon.innerHTML = `
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                        <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                    `;
                }
            } else {
                btnLockCanvas.classList.remove('active');
                if (spanText) spanText.textContent = '锁定画布';
                if (lockIcon) {
                    lockIcon.innerHTML = `
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                        <path d="M7 11V7a5 5 0 0 1 9.9-1"/>
                    `;
                }
            }
            updateEditorControlsLockState();
        });
    }

    function updateEditorControlsLockState() {
        const isLocked = canvas.isLocked;

        // 1. Toolbar and Zoom buttons
        const editButtons = [
            btnAddAttacker, btnAddVps, btnAddPivot, btnAddTarget,
            btnReset, scenarioSelect, btnZoomIn, btnZoomOut, btnZoomReset
        ];
        editButtons.forEach(btn => {
            if (btn) btn.disabled = isLocked;
        });

        // 2. Form buttons
        const formButtons = [btnCreateLink, btnDeleteNode, btnDeleteLink];
        formButtons.forEach(btn => {
            if (btn) btn.disabled = isLocked;
        });

        // 3. Form inputs (make them readonly to allow copying text)
        const textInputs = [
            inputNodeName, inputNodeIP, inputNodeIP2, inputNodeDesc,
            inputTunnelLocalPort, inputTunnelRemotePort, inputWebshellUrl
        ];
        textInputs.forEach(input => {
            if (input) input.readOnly = isLocked;
        });

        // 4. Form dropdowns & radio buttons (disabled is required since they cannot be readOnly)
        const selectInputs = [selectLinkTarget, selectTunnelTool, selectTunnelMode];
        selectInputs.forEach(select => {
            if (select) select.disabled = isLocked;
        });

        inputNodeOS.forEach(radio => {
            if (radio) radio.disabled = isLocked;
        });
    }

    // --- Scenario Load Logic ---
    scenarioSelect.addEventListener('change', (e) => {
        if (canvas.isLocked) return;
        loadScenario(e.target.value);
    });

    function loadScenario(key) {
        const scenario = Scenarios[key];
        if (scenario) {
            canvas.setData(scenario.nodes, scenario.links);
            handleDataChange();
        }
    }

    // --- Form Handlers ---
    
    // Selection state changes
    function handleSelectionChange() {
        const nodeId = canvas.selectedNodeId;
        const linkId = canvas.selectedLinkId;

        // Reset forms visibility
        nodeForm.classList.add('hidden');
        tunnelForm.classList.add('hidden');
        
        // Remove empty state classes
        nodeConfigPanel.querySelectorAll('.config-empty-state').forEach(el => el.style.display = 'flex');
        tunnelConfigPanel.querySelectorAll('.config-empty-state').forEach(el => el.style.display = 'flex');

        if (nodeId) {
            const node = canvas.nodes.find(n => n.id === nodeId);
            if (node) {
                // Hide empty state
                nodeConfigPanel.querySelectorAll('.config-empty-state').forEach(el => el.style.display = 'none');
                nodeForm.classList.remove('hidden');

                // Populate values
                inputNodeName.value = node.name;
                inputNodeIP.value = node.ip;
                inputNodeIP2.value = node.ip2 || '';
                inputNodeDesc.value = node.desc || '';
                
                inputNodeOS.forEach(radio => {
                    radio.checked = radio.value === node.os;
                });

                // Update link target select
                updateLinkTargetDropdown(nodeId);
            }
        } else if (linkId) {
            const link = canvas.links.find(l => l.id === linkId);
            if (link) {
                // Hide empty state
                tunnelConfigPanel.querySelectorAll('.config-empty-state').forEach(el => el.style.display = 'none');
                tunnelForm.classList.remove('hidden');

                // Populate values
                selectTunnelTool.value = link.tool;
                selectTunnelMode.value = link.mode;
                inputTunnelLocalPort.value = link.localPort;
                inputTunnelRemotePort.value = link.remotePort;
                inputWebshellUrl.value = link.webshellUrl || '';

                // Adjust fields visibility based on tool
                adjustTunnelFormFields(link.tool);
            }
        }
        updateEditorControlsLockState();
    }

    // Adjust sub-inputs visibility
    function adjustTunnelFormFields(tool) {
        if (tool === 'neoreg') {
            webshellUrlWrapper.style.display = 'block';
            remotePortWrapper.style.display = 'none';
        } else {
            webshellUrlWrapper.style.display = 'none';
            remotePortWrapper.style.display = 'block';
        }
    }

    // Populate dropdown with potential next-hop targets
    function updateLinkTargetDropdown(currentNodeId) {
        selectLinkTarget.innerHTML = '<option value="">-- 选择目标节点 --</option>';
        
        // Attacker cannot be target. Nodes cannot link to themselves.
        const targets = canvas.nodes.filter(n => n.id !== currentNodeId && n.type !== 'attacker');
        
        targets.forEach(t => {
            const option = document.createElement('option');
            option.value = t.id;
            option.textContent = `${t.name} (${t.ip})`;
            selectLinkTarget.appendChild(option);
        });
    }

    // Bind Node form inputs
    [inputNodeName, inputNodeIP, inputNodeIP2, inputNodeDesc].forEach(el => {
        el.addEventListener('input', updateCurrentNodeData);
    });
    inputNodeOS.forEach(radio => {
        radio.addEventListener('change', updateCurrentNodeData);
    });

    function updateCurrentNodeData() {
        const nodeId = canvas.selectedNodeId;
        if (!nodeId) return;

        const node = canvas.nodes.find(n => n.id === nodeId);
        if (node) {
            node.name = inputNodeName.value;
            node.ip = inputNodeIP.value;
            node.ip2 = inputNodeIP2.value;
            node.desc = inputNodeDesc.value;
            
            const selectedOS = Array.from(inputNodeOS).find(r => r.checked);
            node.os = selectedOS ? selectedOS.value : 'linux';

            canvas.render();
            handleDataChange();
        }
    }

    // Bind Tunnel form inputs
    [selectTunnelTool, selectTunnelMode, inputTunnelLocalPort, inputTunnelRemotePort, inputWebshellUrl].forEach(el => {
        el.addEventListener('change', updateCurrentLinkData);
        el.addEventListener('input', updateCurrentLinkData);
    });

    function updateCurrentLinkData() {
        const linkId = canvas.selectedLinkId;
        if (!linkId) return;

        const link = canvas.links.find(l => l.id === linkId);
        if (link) {
            link.tool = selectTunnelTool.value;
            link.mode = selectTunnelMode.value;
            link.localPort = parseInt(inputTunnelLocalPort.value, 10) || 1080;
            link.remotePort = parseInt(inputTunnelRemotePort.value, 10) || 8080;
            link.webshellUrl = inputWebshellUrl.value;

            adjustTunnelFormFields(link.tool);
            canvas.render();
            handleDataChange();
        }
    }

    // Create Connection action
    btnCreateLink.addEventListener('click', () => {
        const sourceId = canvas.selectedNodeId;
        const targetId = selectLinkTarget.value;
        if (sourceId && targetId) {
            canvas.addLink(sourceId, targetId);
        } else {
            alert('请先选择一个有效的下跳目标节点。');
        }
    });

    // Delete elements
    btnDeleteNode.addEventListener('click', () => {
        if (canvas.selectedNodeId) {
            if (confirm('确认删除该节点吗？关联的所有隧道也将一并删除。')) {
                canvas.deleteNode(canvas.selectedNodeId);
            }
        }
    });

    btnDeleteLink.addEventListener('click', () => {
        if (canvas.selectedLinkId) {
            canvas.deleteLink(canvas.selectedLinkId);
        }
    });

    // --- Generate Output and Update Handbook ---
    function highlightConflictsIfAny() {
        if (currentConflicts && currentConflicts.length > 0) {
            currentConflicts.forEach(c => {
                if (c.nodeId) {
                    canvas.highlightNode(c.nodeId, 'highlighted-danger');
                }
                if (c.linkId1) {
                    canvas.highlightLink(c.linkId1, 'highlighted-danger');
                }
                if (c.linkId2) {
                    canvas.highlightLink(c.linkId2, 'highlighted-danger');
                }
            });
        }
    }

    function handleDataChange() {
        saveToLocalStorage();
        
        // Call generator
        const result = Generators.generate(canvas.nodes, canvas.links);
        currentConflicts = result.conflicts;

        // Reset highlights and re-apply conflict highlights
        canvas.clearHighlights();
        highlightConflictsIfAny();

        renderInstructions(result.steps);
    }

    function renderInstructions(steps) {
        instructionsContainer.innerHTML = '';

        if (steps.length === 0) {
            instructionsContainer.innerHTML = '<p class="config-empty-state">当前没有生成的操作指令。</p>';
            return;
        }

        steps.forEach((step, idx) => {
            // Check if step is a warning conflict card
            if (step.isWarning) {
                const alertCard = document.createElement('div');
                alertCard.className = 'alert-card';
                alertCard.innerHTML = `
                    <div class="alert-icon">⚠️</div>
                    <div class="alert-body">
                        <div class="alert-title">${step.title}</div>
                        <div class="alert-desc" style="white-space: pre-wrap; font-family: var(--font-sans);">${step.info}</div>
                    </div>
                `;
                instructionsContainer.appendChild(alertCard);
                return;
            }

            const timelineStep = document.createElement('div');
            timelineStep.className = 'timeline-step';

            // Marker
            const marker = document.createElement('div');
            marker.className = 'step-marker';
            timelineStep.appendChild(marker);

            // Step Header
            const header = document.createElement('div');
            header.className = 'step-header';
            
            const title = document.createElement('div');
            title.className = 'step-title';
            title.innerHTML = `${step.title} <span class="badge">${step.badge}</span>`;
            header.appendChild(title);
            timelineStep.appendChild(header);

            // Description
            const info = document.createElement('div');
            info.className = 'step-info';
            info.textContent = step.info;
            timelineStep.appendChild(info);

            // Command / Config blocks
            step.commands.forEach((cmd, cIdx) => {
                const codeContainer = document.createElement('div');
                codeContainer.className = 'code-container';

                const codeHeader = document.createElement('div');
                codeHeader.className = 'code-header';

                const codeTitle = document.createElement('div');
                codeTitle.className = 'code-title';
                codeTitle.textContent = cmd.title;
                codeHeader.appendChild(codeTitle);

                const btnCopy = document.createElement('button');
                btnCopy.className = 'btn-copy';
                btnCopy.title = '复制内容';
                btnCopy.innerHTML = `
                    <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                    </svg>
                `;
                btnCopy.addEventListener('click', (e) => {
                    e.stopPropagation();
                    copyToClipboard(cmd.code, btnCopy);
                });
                codeHeader.appendChild(btnCopy);
                codeContainer.appendChild(codeHeader);

                const codeBody = document.createElement('pre');
                codeBody.className = 'code-body';
                const code = document.createElement('code');
                code.textContent = cmd.code;
                codeBody.appendChild(code);
                codeContainer.appendChild(codeBody);

                timelineStep.appendChild(codeContainer);
            });

            // Hover Highlights Interaction
            timelineStep.addEventListener('mouseenter', () => {
                canvas.clearHighlights();
                if (step.nodeId) {
                    canvas.highlightNode(step.nodeId, 'highlighted');
                }
                if (step.linkId) {
                    canvas.highlightLink(step.linkId, 'highlighted');
                }
            });

            timelineStep.addEventListener('mouseleave', () => {
                canvas.clearHighlights();
                highlightConflictsIfAny();
            });

            instructionsContainer.appendChild(timelineStep);
        });
    }

    // Clipboard Copy Helper
    function copyToClipboard(text, btnElement) {
        navigator.clipboard.writeText(text).then(() => {
            const originalHTML = btnElement.innerHTML;
            btnElement.innerHTML = `
                <svg viewBox="0 0 24 24" width="14" height="14" stroke="var(--color-success)" stroke-width="2.5" fill="none">
                    <polyline points="20 6 9 17 4 12"/>
                </svg>
            `;
            setTimeout(() => {
                btnElement.innerHTML = originalHTML;
            }, 1500);
        }).catch(err => {
            console.error('无法复制内容', err);
            alert('复制失败，请手动选择复制。');
        });
    }

    // Copy the entire generated markdown guide
    btnCopyAll.addEventListener('click', () => {
        const result = Generators.generate(canvas.nodes, canvas.links);
        const steps = result.steps;
        let markdown = `# 内网穿透与代理链搭建操作手册\n\n自动生成时间: ${new Date().toLocaleString()}\n\n`;

        steps.forEach(step => {
            if (step.isWarning) {
                markdown += `## ⚠️ ${step.title}\n`;
                markdown += `${step.info}\n\n`;
                return;
            }
            
            markdown += `## ${step.title} [主机: ${step.badge}]\n`;
            markdown += `${step.info}\n\n`;
            
            step.commands.forEach(cmd => {
                markdown += `### ${cmd.title}\n`;
                markdown += `\`\`\`${cmd.type === 'config' ? 'ini' : 'bash'}\n`;
                markdown += `${cmd.code}\n`;
                markdown += `\`\`\`\n\n`;
            });
        });

        copyToClipboard(markdown, btnCopyAll);
    });

    // --- Import Modal UI Interactions ---
    const btnImportTopo = document.getElementById('btn-import-topo');
    const importModal = document.getElementById('import-modal');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const btnCancelImport = document.getElementById('btn-cancel-import');
    const btnConfirmImport = document.getElementById('btn-confirm-import');
    const importText = document.getElementById('import-text');

    if (btnImportTopo && importModal) {
        btnImportTopo.addEventListener('click', () => {
            importText.value = '';
            importModal.classList.remove('hidden');
        });

        const hideModal = () => {
            importModal.classList.add('hidden');
        };

        btnCloseModal.addEventListener('click', hideModal);
        btnCancelImport.addEventListener('click', hideModal);

        // Close on overlay click
        importModal.addEventListener('click', (e) => {
            if (e.target === importModal) {
                hideModal();
            }
        });

        btnConfirmImport.addEventListener('click', () => {
            const rawText = importText.value;
            importTopologyFromText(rawText);
            hideModal();
        });
    }

    function importTopologyFromText(text) {
        if (!text || !text.trim()) {
            alert('输入内容不能为空。');
            return;
        }

        const lines = text.split('\n');
        const parsedNodes = [];

        // Subnet helper function: returns '192.168.182' for '192.168.182.44'
        function getSubnet(ipStr) {
            if (!ipStr) return null;
            const parts = ipStr.trim().split('.');
            if (parts.length >= 3) {
                return parts.slice(0, 3).join('.');
            }
            return null;
        }

        lines.forEach(line => {
            const trimmed = line.trim();
            if (!trimmed) return;

            // Split line by '|' (Markdown table) or ',' / ';' / '\t'
            let cells = [];
            if (trimmed.startsWith('|') || trimmed.endsWith('|') || trimmed.includes('|')) {
                cells = trimmed.split('|').map(c => c.trim()).filter(c => c !== '');
            } else if (trimmed.includes('\t')) {
                cells = trimmed.split('\t').map(c => c.trim());
            } else if (trimmed.includes(',')) {
                cells = trimmed.split(',').map(c => c.trim());
            } else if (trimmed.includes(';')) {
                cells = trimmed.split(';').map(c => c.trim());
            } else {
                // Split by double space or spaces
                cells = trimmed.split(/\s{2,}/).map(c => c.trim());
            }

            if (cells.length < 2) return;

            // Ignore header row (e.g. contains '机器' or 'IP' or 'OS')
            const isHeader = cells.some(cell => {
                const lower = cell.toLowerCase();
                return lower.includes('ip') || lower.includes('os') || lower.includes('角色') || lower.includes('机器') || cell.includes('---');
            });
            if (isHeader) return;

            // Extract Name, IP(s), OS, Role
            const name = cells[0];
            const ipRaw = cells[1] || '';
            const osRaw = (cells[2] || '').toLowerCase();
            const role = cells[3] || '';

            // Extract individual IPs
            const ips = ipRaw.split(/[\/\s,;]+/).map(ip => ip.trim()).filter(ip => {
                // Basic check for IPv4 structure
                return /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(ip);
            });

            if (ips.length === 0) return;

            // Map OS type
            let os = 'linux';
            if (osRaw.includes('win') || osRaw.includes('server 20') || osRaw.includes('ad') || osRaw.includes('microsoft') || osRaw.includes('mssql')) {
                os = 'windows';
            }

            // Map node type
            let type = 'target';
            const roleLower = role.toLowerCase();
            const nameLower = name.toLowerCase();
            if (roleLower.includes('vps') || nameLower.includes('vps')) {
                type = 'vps';
            } else if (roleLower.includes('跳板') || roleLower.includes('pivot') || roleLower.includes('入口') || ips.length > 1) {
                type = 'pivot';
            }

            parsedNodes.push({
                id: `n_imp_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
                name: name,
                type: type,
                ip: ips[0] || '10.10.10.10',
                ip2: ips[1] || '',
                os: os,
                desc: role,
                ips: ips // Keep parsed IPs for subnet routing matching
            });
        });

        if (parsedNodes.length === 0) {
            alert('未能解析出任何有效的机器节点，请检查格式是否正确。');
            return;
        }

        // --- Build Topology Graph (Nodes & Links) ---
        // Attacker is always Hop 0
        const attackerNode = {
            id: 'n_atk_default',
            name: '攻击机 (Kali)',
            type: 'attacker',
            ip: '192.168.120.5',
            ip2: '',
            os: 'linux',
            desc: '本地攻击控制端',
            x: 80,
            y: 250,
            ips: ['192.168.120.5']
        };

        const newNodes = [attackerNode];
        const newLinks = [];

        // Check if there is already an attacker in parsed list, replace default if exists
        const userAttackerIdx = parsedNodes.findIndex(n => n.type === 'attacker');
        if (userAttackerIdx !== -1) {
            const userAtk = parsedNodes.splice(userAttackerIdx, 1)[0];
            attackerNode.id = userAtk.id;
            attackerNode.name = userAtk.name;
            attackerNode.ip = userAtk.ip;
            attackerNode.ips = userAtk.ips;
        }

        // Find the outer entry gateway node (Hop 1)
        // Usually, the first node in the table or node with '入口' / 'vps'
        let gatewayNode = parsedNodes.find(n => n.desc.includes('入口') || n.desc.includes('网关') || n.type === 'vps' || n.type === 'pivot');
        if (!gatewayNode) {
            gatewayNode = parsedNodes[0];
        }

        // Remove gatewayNode from parsedNodes array to process it
        const gatewayIdx = parsedNodes.indexOf(gatewayNode);
        if (gatewayIdx !== -1) {
            parsedNodes.splice(gatewayIdx, 1);
        }

        newNodes.push(gatewayNode);

        // Link Attacker to Gateway (Hop 1)
        newLinks.push({
            id: `l_imp_${Date.now()}_0`,
            source: attackerNode.id,
            target: gatewayNode.id,
            tool: 'chisel',
            mode: 'reverse-socks5',
            localPort: 1080,
            remotePort: 8080,
            webshellUrl: ''
        });

        // Track hop level and visited nodes for BFS traversal
        const hopLevels = {};
        hopLevels[attackerNode.id] = 0;
        hopLevels[gatewayNode.id] = 1;

        const queue = [gatewayNode];
        const visited = new Set([attackerNode.id, gatewayNode.id]);

        let localPortCounter = 1081;
        let remotePortCounter = 8081;

        // BFS: Traverse nodes and link via shared subnets
        while (queue.length > 0) {
            const u = queue.shift();
            const uHop = hopLevels[u.id];

            // Find all unvisited nodes v that share a subnet with u
            const subnetsU = u.ips.map(ip => getSubnet(ip)).filter(Boolean);

            for (let i = parsedNodes.length - 1; i >= 0; i--) {
                const v = parsedNodes[i];
                if (visited.has(v.id)) continue;

                const subnetsV = v.ips.map(ip => getSubnet(ip)).filter(Boolean);
                const hasSharedSubnet = subnetsU.some(subU => subnetsV.includes(subU));

                if (hasSharedSubnet) {
                    newNodes.push(v);
                    visited.add(v.id);
                    hopLevels[v.id] = uHop + 1;

                    // Automatically determine tunnel tool & mode:
                    // If target is Windows, use chisel; if Linux, use chisel. If role includes 'webshell', use neoreg.
                    let tool = 'chisel';
                    let mode = 'reverse-socks5';
                    if (v.desc.toLowerCase().includes('webshell') || v.desc.includes('neoreg')) {
                        tool = 'neoreg';
                        mode = 'socks5';
                    }

                    newLinks.push({
                        id: `l_imp_${Date.now()}_${localPortCounter}`,
                        source: u.id,
                        target: v.id,
                        tool: tool,
                        mode: mode,
                        localPort: localPortCounter++,
                        remotePort: remotePortCounter++,
                        webshellUrl: ''
                    });

                    queue.push(v);
                    parsedNodes.splice(i, 1); // Remove from list of unprocessed
                }
            }
        }

        // Connect any remaining isolated/unvisited nodes directly to the gateway or last hop node
        if (parsedNodes.length > 0) {
            // Find host with max hop level in newNodes
            let maxHopNode = gatewayNode;
            let maxHop = 1;
            newNodes.forEach(n => {
                if (hopLevels[n.id] && hopLevels[n.id] > maxHop) {
                    maxHop = hopLevels[n.id];
                    maxHopNode = n;
                }
            });

            parsedNodes.forEach(v => {
                newNodes.push(v);
                hopLevels[v.id] = maxHop + 1;
                newLinks.push({
                    id: `l_imp_${Date.now()}_${localPortCounter}`,
                    source: maxHopNode.id,
                    target: v.id,
                    tool: 'chisel',
                    mode: 'reverse-socks5',
                    localPort: localPortCounter++,
                    remotePort: remotePortCounter++,
                    webshellUrl: ''
                });
            });
        }

        // --- Calculate Layout Coordinates ---
        // Group nodes by hop level
        const columns = {};
        newNodes.forEach(n => {
            const h = hopLevels[n.id] || 0;
            if (!columns[h]) columns[h] = [];
            columns[h].push(n);
        });

        // Use standard dimensions if rect is not ready/visible
        const rect = canvas.svg.getBoundingClientRect();
        const width = rect.width || 800;
        const height = rect.height || 500;
        const colKeys = Object.keys(columns).map(Number).sort((a, b) => a - b);
        const colCount = colKeys.length;

        colKeys.forEach((h, colIdx) => {
            const nodesInCol = columns[h];
            const nodesCount = nodesInCol.length;

            // X calculation: distribute columns across width
            // Hop 0 is attacker: x = 80.
            // Other columns distributed from 240 onwards.
            let x = 80;
            if (colIdx > 0) {
                if (colCount > 2) {
                    x = 240 + (colIdx - 1) * ((width - 340) / (colCount - 2));
                } else {
                    x = width / 2 + 100;
                }
            }

            nodesInCol.forEach((n, idx) => {
                // Y calculation: distribute vertically
                let y = height / 2;
                if (nodesCount > 1) {
                    const topPadding = 80;
                    const bottomPadding = 80;
                    const availableHeight = height - topPadding - bottomPadding;
                    y = topPadding + idx * (availableHeight / (nodesCount - 1));
                }
                n.x = x;
                n.y = y;

                // Clean temporary array ips
                delete n.ips;
            });
        });

        // Set to Canvas
        canvas.setData(newNodes, newLinks);
        handleDataChange();
        
        // Reset scenario select to custom
        scenarioSelect.value = 'custom';
        saveToLocalStorage();
    }

    // --- Local Storage Management ---
    function saveToLocalStorage() {
        const data = {
            nodes: canvas.nodes,
            links: canvas.links,
            selectedScenario: scenarioSelect.value
        };
        localStorage.setItem('proxy_helper_topology', JSON.stringify(data));
    }

    function loadFromLocalStorage() {
        const raw = localStorage.getItem('proxy_helper_topology');
        if (raw) {
            try {
                const data = JSON.parse(raw);
                if (data.nodes && data.nodes.length > 0) {
                    canvas.setData(data.nodes, data.links);
                    scenarioSelect.value = data.selectedScenario || 'custom';
                    handleDataChange();
                    return;
                }
            } catch (e) {
                console.error('加载本地缓存失败', e);
            }
        }
        
        // If no cache, load default preset
        loadScenario('vps-socks5');
    }

    // Start App
    loadFromLocalStorage();
});
