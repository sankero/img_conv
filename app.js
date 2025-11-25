// Image Converter Application
class ImageConverter {
    constructor() {
        this.files = [];
        this.results = [];
        this.initializeElements();
        this.attachEventListeners();
    }

    initializeElements() {
        // Drop zone
        this.dropZone = document.getElementById('dropZone');
        this.fileInput = document.getElementById('fileInput');
        this.fileSelectBtn = document.getElementById('fileSelectBtn');

        // Options
        this.conversionOptions = document.getElementById('conversionOptions');
        this.outputFormat = document.getElementById('outputFormat');
        this.quality = document.getElementById('quality');
        this.qualityValue = document.getElementById('qualityValue');
        this.qualityOption = document.getElementById('qualityOption');
        this.resizeOption = document.getElementById('resizeOption');
        this.resizeControls = document.getElementById('resizeControls');
        this.width = document.getElementById('width');
        this.height = document.getElementById('height');
        this.maintainAspectRatio = document.getElementById('maintainAspectRatio');

        // Actions
        this.convertBtn = document.getElementById('convertBtn');
        this.clearBtn = document.getElementById('clearBtn');

        // File list
        this.fileList = document.getElementById('fileList');
        this.fileItems = document.getElementById('fileItems');

        // Progress
        this.progressSection = document.getElementById('progressSection');
        this.progressFill = document.getElementById('progressFill');
        this.progressText = document.getElementById('progressText');

        // Results
        this.resultsSection = document.getElementById('resultsSection');
        this.resultItems = document.getElementById('resultItems');
        this.downloadAllBtn = document.getElementById('downloadAllBtn');
    }

    attachEventListeners() {
        // Drop zone events
        this.dropZone.addEventListener('click', () => this.fileInput.click());
        this.fileSelectBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.fileInput.click();
        });

        this.dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.dropZone.classList.add('dragover');
        });

        this.dropZone.addEventListener('dragleave', () => {
            this.dropZone.classList.remove('dragover');
        });

        this.dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            this.dropZone.classList.remove('dragover');
            this.handleFiles(e.dataTransfer.files);
        });

        this.fileInput.addEventListener('change', (e) => {
            this.handleFiles(e.target.files);
        });

        // Options events
        this.outputFormat.addEventListener('change', () => this.updateQualityOption());
        this.quality.addEventListener('input', (e) => {
            this.qualityValue.textContent = e.target.value;
        });

        this.resizeOption.addEventListener('change', (e) => {
            this.resizeControls.classList.toggle('hidden', !e.target.checked);
        });

        this.width.addEventListener('input', () => this.handleDimensionChange('width'));
        this.height.addEventListener('input', () => this.handleDimensionChange('height'));

        // Action buttons
        this.convertBtn.addEventListener('click', () => this.convertImages());
        this.clearBtn.addEventListener('click', () => this.clearAll());
        this.downloadAllBtn.addEventListener('click', () => this.downloadAll());
    }

    updateQualityOption() {
        const format = this.outputFormat.value;
        // Show quality option only for JPEG and WebP
        if (format === 'jpeg' || format === 'webp') {
            this.qualityOption.classList.remove('hidden');
        } else {
            this.qualityOption.classList.add('hidden');
        }
    }

    handleDimensionChange(changedDimension) {
        if (!this.maintainAspectRatio.checked || this.files.length === 0) return;

        const file = this.files[0];
        if (!file.dimensions) return;

        const aspectRatio = file.dimensions.width / file.dimensions.height;

        if (changedDimension === 'width' && this.width.value) {
            this.height.value = Math.round(this.width.value / aspectRatio);
        } else if (changedDimension === 'height' && this.height.value) {
            this.width.value = Math.round(this.height.value * aspectRatio);
        }
    }

    async handleFiles(fileList) {
        this.files = [];
        this.fileItems.innerHTML = '';

        for (let file of fileList) {
            if (!file.type.startsWith('image/')) continue;

            const fileData = {
                file: file,
                name: file.name,
                size: file.size,
                type: file.type,
                preview: null,
                dimensions: null
            };

            // Create preview
            try {
                const preview = await this.createPreview(file);
                fileData.preview = preview.url;
                fileData.dimensions = preview.dimensions;
            } catch (error) {
                console.error('Preview creation failed:', error);
            }

            this.files.push(fileData);
            this.renderFileItem(fileData);
        }

        if (this.files.length > 0) {
            this.conversionOptions.classList.remove('hidden');
            this.fileList.classList.remove('hidden');
            this.updateQualityOption();
        }
    }

    createPreview(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = (e) => {
                if (file.type === 'image/svg+xml') {
                    resolve({
                        url: e.target.result,
                        dimensions: { width: 0, height: 0 }
                    });
                } else {
                    const img = new Image();
                    img.onload = () => {
                        resolve({
                            url: e.target.result,
                            dimensions: { width: img.width, height: img.height }
                        });
                    };
                    img.onerror = reject;
                    img.src = e.target.result;
                }
            };

            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    renderFileItem(fileData) {
        const div = document.createElement('div');
        div.className = 'file-item';

        const formatSize = (bytes) => {
            if (bytes < 1024) return bytes + ' B';
            if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
            return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
        };

        const dimensions = fileData.dimensions
            ? `${fileData.dimensions.width} × ${fileData.dimensions.height}`
            : '不明';

        div.innerHTML = `
            ${fileData.preview ? `<img src="${fileData.preview}" alt="Preview">` : '<div style="width:60px;height:60px;background:#ddd;"></div>'}
            <div class="file-info">
                <div class="file-name">${fileData.name}</div>
                <div class="file-meta">${formatSize(fileData.size)} | ${dimensions}</div>
            </div>
            <div class="file-actions">
                <button class="btn btn-danger" onclick="converter.removeFile('${fileData.name}')">削除</button>
            </div>
        `;

        this.fileItems.appendChild(div);
    }

    removeFile(fileName) {
        this.files = this.files.filter(f => f.name !== fileName);
        if (this.files.length === 0) {
            this.clearAll();
        } else {
            this.fileItems.innerHTML = '';
            this.files.forEach(f => this.renderFileItem(f));
        }
    }

    async convertImages() {
        if (this.files.length === 0) return;

        this.results = [];
        this.resultItems.innerHTML = '';
        this.progressSection.classList.remove('hidden');
        this.resultsSection.classList.add('hidden');
        this.convertBtn.disabled = true;

        const format = this.outputFormat.value;
        const quality = this.quality.value / 100;
        const resize = this.resizeOption.checked;
        const targetWidth = this.width.value ? parseInt(this.width.value) : null;
        const targetHeight = this.height.value ? parseInt(this.height.value) : null;

        for (let i = 0; i < this.files.length; i++) {
            const fileData = this.files[i];
            this.updateProgress(i, this.files.length);

            try {
                const result = await this.convertImage(fileData, {
                    format,
                    quality,
                    resize,
                    targetWidth,
                    targetHeight
                });
                this.results.push(result);
            } catch (error) {
                this.results.push({
                    success: false,
                    originalName: fileData.name,
                    error: error.message
                });
            }
        }

        this.updateProgress(this.files.length, this.files.length);
        this.showResults();
        this.convertBtn.disabled = false;
    }

    async convertImage(fileData, options) {
        const { format, quality, resize, targetWidth, targetHeight } = options;

        // Handle SVG separately
        if (fileData.type === 'image/svg+xml') {
            if (format === 'svg') {
                return {
                    success: true,
                    originalName: fileData.name,
                    fileName: fileData.name,
                    blob: fileData.file,
                    size: fileData.size,
                    preview: fileData.preview
                };
            } else {
                // Convert SVG to raster format
                return await this.convertSvgToRaster(fileData, options);
            }
        }

        return new Promise((resolve, reject) => {
            const img = new Image();

            img.onload = () => {
                try {
                    const canvas = document.createElement('canvas');
                    const ctx = canvas.getContext('2d');

                    // Calculate dimensions
                    let width = img.width;
                    let height = img.height;

                    if (resize) {
                        if (targetWidth && targetHeight) {
                            width = targetWidth;
                            height = targetHeight;
                        } else if (targetWidth) {
                            width = targetWidth;
                            height = Math.round(img.height * (targetWidth / img.width));
                        } else if (targetHeight) {
                            height = targetHeight;
                            width = Math.round(img.width * (targetHeight / img.height));
                        }
                    }

                    canvas.width = width;
                    canvas.height = height;

                    // Draw image
                    ctx.drawImage(img, 0, 0, width, height);

                    // Convert to desired format
                    const mimeType = this.getMimeType(format);

                    canvas.toBlob((blob) => {
                        if (!blob) {
                            reject(new Error('変換に失敗しました'));
                            return;
                        }

                        const fileName = this.getNewFileName(fileData.name, format);
                        const preview = canvas.toDataURL(mimeType, quality);

                        resolve({
                            success: true,
                            originalName: fileData.name,
                            fileName: fileName,
                            blob: blob,
                            size: blob.size,
                            preview: preview,
                            dimensions: { width, height }
                        });
                    }, mimeType, quality);

                } catch (error) {
                    reject(error);
                }
            };

            img.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
            img.src = fileData.preview;
        });
    }

    async convertSvgToRaster(fileData, options) {
        const { format, quality } = options;

        return new Promise((resolve, reject) => {
            const img = new Image();

            img.onload = () => {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');

                // Use default SVG size or specified dimensions
                let width = options.targetWidth || img.width || 800;
                let height = options.targetHeight || img.height || 600;

                if (options.resize) {
                    if (options.targetWidth && !options.targetHeight) {
                        width = options.targetWidth;
                        height = Math.round(img.height * (options.targetWidth / img.width));
                    } else if (options.targetHeight && !options.targetWidth) {
                        height = options.targetHeight;
                        width = Math.round(img.width * (options.targetHeight / img.height));
                    }
                }

                canvas.width = width;
                canvas.height = height;

                ctx.drawImage(img, 0, 0, width, height);

                const mimeType = this.getMimeType(format);

                canvas.toBlob((blob) => {
                    if (!blob) {
                        reject(new Error('SVG変換に失敗しました'));
                        return;
                    }

                    const fileName = this.getNewFileName(fileData.name, format);
                    const preview = canvas.toDataURL(mimeType, quality);

                    resolve({
                        success: true,
                        originalName: fileData.name,
                        fileName: fileName,
                        blob: blob,
                        size: blob.size,
                        preview: preview,
                        dimensions: { width, height }
                    });
                }, mimeType, quality);
            };

            img.onerror = () => reject(new Error('SVG画像の読み込みに失敗しました'));
            img.src = fileData.preview;
        });
    }

    getMimeType(format) {
        const mimeTypes = {
            'png': 'image/png',
            'jpeg': 'image/jpeg',
            'webp': 'image/webp',
            'bmp': 'image/bmp',
            'gif': 'image/gif',
            'svg': 'image/svg+xml'
        };
        return mimeTypes[format] || 'image/png';
    }

    getNewFileName(originalName, format) {
        const nameWithoutExt = originalName.replace(/\.[^/.]+$/, '');
        const extension = format === 'jpeg' ? 'jpg' : format;
        return `${nameWithoutExt}.${extension}`;
    }

    updateProgress(current, total) {
        const percentage = (current / total) * 100;
        this.progressFill.style.width = percentage + '%';
        this.progressText.textContent = `${current} / ${total}`;
    }

    showResults() {
        this.resultsSection.classList.remove('hidden');

        this.results.forEach(result => {
            this.renderResultItem(result);
        });
    }

    renderResultItem(result) {
        const div = document.createElement('div');
        div.className = 'result-item';

        const formatSize = (bytes) => {
            if (bytes < 1024) return bytes + ' B';
            if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
            return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
        };

        if (result.success) {
            const dimensions = result.dimensions
                ? `${result.dimensions.width} × ${result.dimensions.height}`
                : '';

            div.innerHTML = `
                ${result.preview ? `<img src="${result.preview}" alt="Result">` : ''}
                <div class="result-info">
                    <div class="result-name">${result.fileName}</div>
                    <div class="result-meta">${formatSize(result.size)} ${dimensions ? '| ' + dimensions : ''}</div>
                    <div class="result-success">✓ 変換成功</div>
                </div>
                <button class="btn btn-success" onclick="converter.downloadSingle(${this.results.indexOf(result)})">
                    ダウンロード
                </button>
            `;
        } else {
            div.innerHTML = `
                <div class="result-info">
                    <div class="result-name">${result.originalName}</div>
                    <div class="result-error">✗ エラー: ${result.error}</div>
                </div>
            `;
        }

        this.resultItems.appendChild(div);
    }

    downloadSingle(index) {
        const result = this.results[index];
        if (!result.success) return;

        const url = URL.createObjectURL(result.blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = result.fileName;
        a.click();
        URL.revokeObjectURL(url);
    }

    async downloadAll() {
        const successResults = this.results.filter(r => r.success);

        if (successResults.length === 0) return;

        if (successResults.length === 1) {
            this.downloadSingle(this.results.indexOf(successResults[0]));
            return;
        }

        // For multiple files, download one by one with a small delay
        for (let i = 0; i < successResults.length; i++) {
            const result = successResults[i];
            const index = this.results.indexOf(result);

            setTimeout(() => {
                this.downloadSingle(index);
            }, i * 100); // 100ms delay between downloads
        }
    }

    clearAll() {
        this.files = [];
        this.results = [];
        this.fileItems.innerHTML = '';
        this.resultItems.innerHTML = '';
        this.conversionOptions.classList.add('hidden');
        this.fileList.classList.add('hidden');
        this.progressSection.classList.add('hidden');
        this.resultsSection.classList.add('hidden');
        this.fileInput.value = '';
        this.width.value = '';
        this.height.value = '';
        this.resizeOption.checked = false;
        this.resizeControls.classList.add('hidden');
    }
}

// Initialize the application
const converter = new ImageConverter();
