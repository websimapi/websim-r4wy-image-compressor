class ImageCompressor {
    constructor() {
        this.images = [];
        this.processedImages = [];
        this.settings = {
            mode: 'quality',
            quality: 0.8,
            targetSize: 500,
            maxWidth: 1920,
            maxHeight: 1080,
            outputFormat: 'webp',
            maintainAspect: true,
            preserveTransparency: true,
            pngCompression: 'lossless'
        };
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.updateSettingsDisplay();
        this.registerServiceWorker();
    }

    bindEvents() {
        const uploadArea = document.getElementById('uploadArea');
        const fileInput = document.getElementById('fileInput');
        const selectBtn = document.getElementById('selectBtn');
        
        // Upload events
        uploadArea.addEventListener('click', () => fileInput.click());
        uploadArea.addEventListener('dragover', this.handleDragOver.bind(this));
        uploadArea.addEventListener('dragleave', this.handleDragLeave.bind(this));
        uploadArea.addEventListener('drop', this.handleDrop.bind(this));
        fileInput.addEventListener('change', this.handleFileSelect.bind(this));
        selectBtn.addEventListener('click', () => fileInput.click());

        // Settings events
        document.getElementById('compressionMode').addEventListener('change', this.updateSettingsDisplay.bind(this));
        document.getElementById('outputFormat').addEventListener('change', this.updateSettingsDisplay.bind(this));
        document.getElementById('quality').addEventListener('input', this.updateQualityDisplay.bind(this));
        document.getElementById('resetSettings').addEventListener('click', this.resetSettings.bind(this));
        document.getElementById('processImages').addEventListener('click', this.processImages.bind(this));
        document.getElementById('downloadAll').addEventListener('click', this.downloadAllAsZip.bind(this));

        // Settings change events
        ['compressionMode', 'quality', 'targetSize', 'maxWidth', 'maxHeight', 'outputFormat', 'maintainAspect', 'preserveTransparency', 'pngCompression'].forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.addEventListener('change', this.updateSettings.bind(this));
            }
        });
    }

    handleDragOver(e) {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('uploadArea').classList.add('dragover');
    }

    handleDragLeave(e) {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('uploadArea').classList.remove('dragover');
    }

    handleDrop(e) {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('uploadArea').classList.remove('dragover');
        
        const files = Array.from(e.dataTransfer.files).filter(file => file.type.startsWith('image/'));
        this.handleFiles(files);
    }

    handleFileSelect(e) {
        const files = Array.from(e.target.files);
        this.handleFiles(files);
    }

    handleFiles(files) {
        if (files.length === 0) return;

        this.images = files.map((file, index) => ({
            id: Date.now() + index,
            file,
            name: file.name,
            size: file.size,
            type: file.type,
            preview: null
        }));

        this.showSettingsPanel();
        this.generatePreviews();
    }

    showSettingsPanel() {
        document.getElementById('settingsPanel').style.display = 'block';
        document.getElementById('settingsPanel').scrollIntoView({ behavior: 'smooth' });
    }

    async generatePreviews() {
        for (const image of this.images) {
            try {
                image.preview = await this.createImagePreview(image.file);
            } catch (error) {
                console.error('Error generating preview:', error);
            }
        }
    }

    createImagePreview(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.readAsDataURL(file);
        });
    }

    updateSettingsDisplay() {
        const mode = document.getElementById('compressionMode').value;
        const outputFormat = document.getElementById('outputFormat').value;
        
        // Hide all mode-specific groups
        document.getElementById('qualityGroup').style.display = 'none';
        document.getElementById('targetSizeGroup').style.display = 'none';
        document.getElementById('dimensionsGroup').style.display = 'none';

        // Show relevant group based on mode
        switch (mode) {
            case 'quality':
                document.getElementById('qualityGroup').style.display = 'block';
                break;
            case 'size':
                document.getElementById('targetSizeGroup').style.display = 'block';
                break;
            case 'dimensions':
                document.getElementById('dimensionsGroup').style.display = 'block';
                break;
        }

        // Show PNG compression options only when PNG is selected as output format
        const pngGroup = document.getElementById('pngCompressionGroup');
        if (outputFormat === 'png') {
            pngGroup.style.display = 'block';
        } else {
            pngGroup.style.display = 'none';
        }

        // Show transparency option for formats that support it
        const transparencyGroup = document.getElementById('transparencyGroup');
        if (outputFormat === 'png' || outputFormat === 'webp' || outputFormat === 'original') {
            transparencyGroup.style.display = 'block';
        } else {
            transparencyGroup.style.display = 'none';
            // Auto-disable transparency for JPEG
            if (outputFormat === 'jpeg') {
                document.getElementById('preserveTransparency').checked = false;
            }
        }
            
        // Update settings after display changes
        this.updateSettings();
    }

    updateQualityDisplay() {
        const quality = document.getElementById('quality').value;
        document.getElementById('qualityValue').textContent = `${quality}%`;
    }

    updateSettings() {
        this.settings = {
            mode: document.getElementById('compressionMode').value,
            quality: parseInt(document.getElementById('quality').value) / 100,
            targetSize: parseInt(document.getElementById('targetSize').value),
            maxWidth: parseInt(document.getElementById('maxWidth').value),
            maxHeight: parseInt(document.getElementById('maxHeight').value),
            outputFormat: document.getElementById('outputFormat').value,
            maintainAspect: document.getElementById('maintainAspect').checked,
            preserveTransparency: document.getElementById('preserveTransparency').checked,
            pngCompression: document.getElementById('pngCompression').value
        };
    }

    resetSettings() {
        document.getElementById('compressionMode').value = 'quality';
        document.getElementById('quality').value = 80;
        document.getElementById('targetSize').value = 500;
        document.getElementById('maxWidth').value = 1920;
        document.getElementById('maxHeight').value = 1080;
        document.getElementById('outputFormat').value = 'webp';
        document.getElementById('maintainAspect').checked = true;
        document.getElementById('preserveTransparency').checked = true;
        document.getElementById('pngCompression').value = 'lossless';
        
        this.updateQualityDisplay();
        this.updateSettingsDisplay();
        this.updateSettings();
    }

    async processImages() {
        if (this.images.length === 0) return;

        this.showProgressSection();
        this.processedImages = [];

        const progressText = document.getElementById('progressText');
        const progressFill = document.getElementById('progressFill');

        for (let i = 0; i < this.images.length; i++) {
            const image = this.images[i];
            progressText.textContent = `${i + 1} / ${this.images.length}`;
            progressFill.style.width = `${((i + 1) / this.images.length) * 100}%`;

            try {
                const processed = await this.compressImage(image);
                this.processedImages.push(processed);
            } catch (error) {
                console.error('Error processing image:', error);
                this.processedImages.push({
                    ...image,
                    error: error.message,
                    compressed: null
                });
            }

            // Small delay to show progress
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        this.hideProgressSection();
        this.showResults();
    }

    getOutputFormat(originalType) {
        if (this.settings.outputFormat === 'original') {
            return originalType;
        }
        
        const formatMap = {
            'jpeg': 'image/jpeg',
            'png': 'image/png',
            'webp': 'image/webp'
        };
        
        return formatMap[this.settings.outputFormat] || originalType;
    }

    getCompressionQuality(image, outputFormat) {
        // For PNG lossless, don't use quality
        if (outputFormat === 'image/png' && this.settings.pngCompression === 'lossless') {
            return 1.0;
        }
        
        if (this.settings.mode === 'quality') {
            return this.settings.quality;
        } else if (this.settings.mode === 'size') {
            // Improved algorithm for target size compression
            const targetSizeKB = this.settings.targetSize;
            const originalSizeKB = image.size / 1024;
            
            if (targetSizeKB >= originalSizeKB) {
                return 0.95; // High quality if target is larger than original
            }
            
            // Calculate compression ratio needed
            const compressionRatio = targetSizeKB / originalSizeKB;
            
            // Estimate quality based on compression ratio and format
            let quality;
            if (outputFormat === 'image/webp') {
                // WebP is more efficient, can use higher quality for same size
                if (compressionRatio > 0.7) {
                    quality = 0.9;
                } else if (compressionRatio > 0.4) {
                    quality = 0.6 + (compressionRatio - 0.4) * 1.0;
                } else {
                    quality = 0.3 + compressionRatio * 0.75;
                }
            } else if (outputFormat === 'image/jpeg') {
                // JPEG standard quality curve
                if (compressionRatio > 0.8) {
                    quality = 0.9;
                } else if (compressionRatio > 0.5) {
                    quality = 0.7 + (compressionRatio - 0.5) * 0.6;
                } else if (compressionRatio > 0.2) {
                    quality = 0.4 + (compressionRatio - 0.2) * 1.0;
                } else {
                    quality = 0.1 + compressionRatio * 1.5;
                }
            } else {
                // PNG or other formats
                quality = Math.max(0.3, compressionRatio * 1.2);
            }
            
            return Math.max(0.1, Math.min(0.95, quality));
        }
        
        return this.settings.quality;
    }

    async compressImage(image) {
        return new Promise((resolve, reject) => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            const img = new Image();

            img.onload = () => {
                try {
                    let { width, height } = this.calculateDimensions(img.width, img.height);
                    
                    canvas.width = width;
                    canvas.height = height;
                    
                    const outputFormat = this.getOutputFormat(image.type);
                    const hasTransparency = this.hasImageTransparency(image.type);
                    
                    // Handle transparency based on output format and settings
                    if (this.shouldPreserveTransparency(outputFormat, hasTransparency)) {
                        ctx.clearRect(0, 0, width, height);
                    } else {
                        // Fill with white background for formats that don't support transparency
                        ctx.fillStyle = '#ffffff';
                        ctx.fillRect(0, 0, width, height);
                    }
                    
                    ctx.drawImage(img, 0, 0, width, height);
                    
                    // Handle compression based on output format
                    this.handleFormatSpecificCompression(canvas, outputFormat, image, width, height, resolve, reject);
                    
                } catch (error) {
                    reject(error);
                }
            };

            img.onerror = () => reject(new Error('Failed to load image'));
            img.src = image.preview;
        });
    }

    hasImageTransparency(imageType) {
        return imageType === 'image/png' || imageType === 'image/webp' || imageType === 'image/gif';
    }

    shouldPreserveTransparency(outputFormat, hasTransparency) {
        if (!hasTransparency || !this.settings.preserveTransparency) {
            return false;
        }
        
        // Only these formats support transparency
        return outputFormat === 'image/png' || outputFormat === 'image/webp';
    }

    handleFormatSpecificCompression(canvas, outputFormat, image, width, height, resolve, reject) {
        switch (outputFormat) {
            case 'image/png':
                this.compressPNG(canvas, image, width, height, resolve, reject);
                break;
            case 'image/jpeg':
                this.compressJPEG(canvas, image, width, height, resolve, reject);
                break;
            case 'image/webp':
                this.compressWebP(canvas, image, width, height, resolve, reject);
                break;
            default:
                // Fallback to WebP for unknown formats
                this.compressWebP(canvas, image, width, height, resolve, reject);
                break;
        }
    }

    compressPNG(canvas, image, width, height, resolve, reject) {
        if (this.settings.pngCompression === 'lossless') {
            // True lossless PNG compression
            canvas.toBlob((blob) => {
                this.handleCompressedBlob(blob, image, 'image/png', width, height, 100, resolve, reject);
            }, 'image/png');
        } else {
            // Lossy PNG compression (convert to WebP then back, or use quality-based approach)
            if (this.settings.mode === 'size') {
                this.compressToTargetSize(canvas, 'image/png', image, width, height, resolve, reject);
            } else {
                const quality = this.getCompressionQuality(image, 'image/png');
                
                // For lossy PNG, we'll use a technique of reducing colors or converting via WebP
                if (this.shouldPreserveTransparency('image/png', true)) {
                    // Use WebP as intermediate for lossy compression with transparency
                    canvas.toBlob((webpBlob) => {
                        if (!webpBlob) {
                            // Fallback to lossless PNG
                            canvas.toBlob((pngBlob) => {
                                this.handleCompressedBlob(pngBlob, image, 'image/png', width, height, Math.round(quality * 100), resolve, reject);
                            }, 'image/png');
                            return;
                        }
                        
                        // Convert WebP back to PNG (this gives us lossy PNG with transparency)
                        const img = new Image();
                        img.onload = () => {
                            const tempCanvas = document.createElement('canvas');
                            const tempCtx = tempCanvas.getContext('2d');
                            tempCanvas.width = width;
                            tempCanvas.height = height;
                            tempCtx.clearRect(0, 0, width, height);
                            tempCtx.drawImage(img, 0, 0);
                            
                            tempCanvas.toBlob((finalBlob) => {
                                this.handleCompressedBlob(finalBlob, image, 'image/png', width, height, Math.round(quality * 100), resolve, reject);
                            }, 'image/png');
                        };
                        img.src = URL.createObjectURL(webpBlob);
                    }, 'image/webp', quality);
                } else {
                    // No transparency needed, can use JPEG quality then convert to PNG
                    canvas.toBlob((jpegBlob) => {
                        const img = new Image();
                        img.onload = () => {
                            const tempCanvas = document.createElement('canvas');
                            const tempCtx = tempCanvas.getContext('2d');
                            tempCanvas.width = width;
                            tempCanvas.height = height;
                            tempCtx.fillStyle = '#ffffff';
                            tempCtx.fillRect(0, 0, width, height);
                            tempCtx.drawImage(img, 0, 0);
                            
                            tempCanvas.toBlob((finalBlob) => {
                                this.handleCompressedBlob(finalBlob, image, 'image/png', width, height, Math.round(quality * 100), resolve, reject);
                            }, 'image/png');
                        };
                        img.src = URL.createObjectURL(jpegBlob);
                    }, 'image/jpeg', quality);
                }
            }
        }
    }

    compressJPEG(canvas, image, width, height, resolve, reject) {
        if (this.settings.mode === 'size') {
            this.compressToTargetSize(canvas, 'image/jpeg', image, width, height, resolve, reject);
        } else {
            const quality = this.getCompressionQuality(image, 'image/jpeg');
            canvas.toBlob((blob) => {
                this.handleCompressedBlob(blob, image, 'image/jpeg', width, height, Math.round(quality * 100), resolve, reject);
            }, 'image/jpeg', quality);
        }
    }

    compressWebP(canvas, image, width, height, resolve, reject) {
        if (this.settings.mode === 'size') {
            this.compressToTargetSize(canvas, 'image/webp', image, width, height, resolve, reject);
        } else {
            const quality = this.getCompressionQuality(image, 'image/webp');
            canvas.toBlob((blob) => {
                this.handleCompressedBlob(blob, image, 'image/webp', width, height, Math.round(quality * 100), resolve, reject);
            }, 'image/webp', quality);
        }
    }

    async compressToTargetSize(canvas, outputFormat, image, width, height, resolve, reject) {
        const targetSize = this.settings.targetSize * 1024; // Convert KB to bytes
        let quality = 0.9;
        let attempts = 0;
        const maxAttempts = 10;
        let lastBlob = null;
        
        // Different starting strategies for different formats
        if (outputFormat === 'image/webp') {
            quality = 0.85; // WebP can start higher
        } else if (outputFormat === 'image/png' && this.settings.pngCompression === 'lossless') {
            // For lossless PNG, we can't use quality, so we'll try dimension reduction instead
            this.compressPNGToTargetSize(canvas, image, width, height, targetSize, resolve, reject);
            return;
        }
        
        const tryCompress = (q) => {
            canvas.toBlob((blob) => {
                if (!blob) {
                    if (lastBlob) {
                        this.handleCompressedBlob(lastBlob, image, outputFormat, width, height, Math.round(q * 100), resolve, reject);
                    } else {
                        reject(new Error('Failed to compress image'));
                    }
                    return;
                }
                
                lastBlob = blob;
                attempts++;
                
                if (blob.size <= targetSize || attempts >= maxAttempts || q <= 0.05) {
                    this.handleCompressedBlob(blob, image, outputFormat, width, height, Math.round(q * 100), resolve, reject);
                } else {
                    // Smarter quality adjustment based on format and current ratio
                    const ratio = targetSize / blob.size;
                    let nextQuality;
                    
                    if (outputFormat === 'image/webp') {
                        // WebP has better compression, more gradual adjustment
                        nextQuality = q * Math.pow(ratio, 0.5);
                    } else if (outputFormat === 'image/jpeg') {
                        // JPEG quality has exponential effect
                        nextQuality = q * Math.pow(ratio, 0.7);
                    } else {
                        // Default approach
                        nextQuality = q * Math.sqrt(ratio);
                    }
                    
                    nextQuality = Math.max(0.05, Math.min(0.95, nextQuality));
                    
                    // Prevent getting stuck in small adjustments
                    if (Math.abs(nextQuality - q) < 0.02) {
                        nextQuality = q - 0.05;
                    }
                    
                    quality = nextQuality;
                    tryCompress(quality);
                }
            }, outputFormat, q);
        };
        
        tryCompress(quality);
    }

    compressPNGToTargetSize(canvas, image, originalWidth, originalHeight, targetSize, resolve, reject) {
        // For lossless PNG target size, we need to reduce dimensions
        let scaleFactor = 1.0;
        let attempts = 0;
        const maxAttempts = 8;
        
        const tryResize = (scale) => {
            const newWidth = Math.round(originalWidth * scale);
            const newHeight = Math.round(originalHeight * scale);
            
            const tempCanvas = document.createElement('canvas');
            const tempCtx = tempCanvas.getContext('2d');
            tempCanvas.width = newWidth;
            tempCanvas.height = newHeight;
            
            tempCtx.clearRect(0, 0, newWidth, newHeight);
            tempCtx.drawImage(canvas, 0, 0, originalWidth, originalHeight, 0, 0, newWidth, newHeight);
            
            tempCanvas.toBlob((blob) => {
                if (!blob) {
                    reject(new Error('Failed to compress PNG to target size'));
                    return;
                }
                
                attempts++;
                
                if (blob.size <= targetSize || attempts >= maxAttempts || scale <= 0.3) {
                    this.handleCompressedBlob(blob, image, 'image/png', newWidth, newHeight, 100, resolve, reject);
                } else {
                    const ratio = targetSize / blob.size;
                    scaleFactor = scale * Math.sqrt(ratio);
                    scaleFactor = Math.max(0.3, Math.min(1.0, scaleFactor));
                    tryResize(scaleFactor);
                }
            }, 'image/png');
        };
        
        tryResize(scaleFactor);
    }

    handleCompressedBlob(blob, image, outputFormat, width, height, quality, resolve, reject) {
        if (!blob) {
            reject(new Error('Failed to compress image'));
            return;
        }

        const compressed = {
            ...image,
            compressed: {
                blob,
                url: URL.createObjectURL(blob),
                size: blob.size,
                width,
                height,
                format: outputFormat,
                quality: quality
            }
        };

        resolve(compressed);
    }

    calculateDimensions(originalWidth, originalHeight) {
        let width = originalWidth;
        let height = originalHeight;

        if (this.settings.mode === 'dimensions') {
            const { maxWidth, maxHeight, maintainAspect } = this.settings;
            
            if (maintainAspect) {
                const aspectRatio = originalWidth / originalHeight;
                
                if (width > maxWidth) {
                    width = maxWidth;
                    height = width / aspectRatio;
                }
                
                if (height > maxHeight) {
                    height = maxHeight;
                    width = height * aspectRatio;
                }
            } else {
                width = Math.min(width, maxWidth);
                height = Math.min(height, maxHeight);
            }
        }

        return { width: Math.round(width), height: Math.round(height) };
    }

    showProgressSection() {
        document.getElementById('progressSection').style.display = 'block';
        document.getElementById('resultsSection').style.display = 'none';
    }

    hideProgressSection() {
        document.getElementById('progressSection').style.display = 'none';
    }

    showResults() {
        const resultsSection = document.getElementById('resultsSection');
        const resultsGrid = document.getElementById('resultsGrid');
        const resultsStats = document.getElementById('resultsStats');
        const downloadAllBtn = document.getElementById('downloadAll');

        // Calculate stats
        const totalOriginalSize = this.processedImages.reduce((sum, img) => sum + img.size, 0);
        const totalCompressedSize = this.processedImages.reduce((sum, img) => {
            return sum + (img.compressed ? img.compressed.size : img.size);
        }, 0);
        const compressionRatio = ((totalOriginalSize - totalCompressedSize) / totalOriginalSize * 100).toFixed(1);
        const compressionClass = compressionRatio >= 0 ? 'compression-ratio' : 'compression-ratio text-error';

        resultsStats.innerHTML = `
            <span>Total Images: ${this.processedImages.length}</span>
            <span>Original Size: ${this.formatFileSize(totalOriginalSize)}</span>
            <span>Compressed Size: ${this.formatFileSize(totalCompressedSize)}</span>
            <span class="${compressionClass}">Space Saved: ${compressionRatio}%</span>
        `;

        // Generate result items
        resultsGrid.innerHTML = '';
        this.processedImages.forEach((image, index) => {
            const resultItem = this.createResultItem(image, index);
            resultsGrid.appendChild(resultItem);
        });

        resultsSection.style.display = 'block';
        downloadAllBtn.style.display = 'inline-flex';
        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }

    createResultItem(image, index) {
        const div = document.createElement('div');
        div.className = 'result-item';

        const compressionRatio = image.compressed 
            ? ((image.size - image.compressed.size) / image.size * 100).toFixed(1)
            : '0';
        const compressionClass = compressionRatio >= 0 ? 'compression-ratio' : 'compression-ratio text-error';

        div.innerHTML = `
            <div class="result-preview">
                <div class="preview-image">
                    <img src="${image.preview}" alt="Original">
                    <div class="preview-label">Original</div>
                </div>
                <div class="preview-image">
                    <img src="${image.compressed ? image.compressed.url : image.preview}" alt="Compressed">
                    <div class="preview-label">Compressed</div>
                </div>
            </div>
            <div class="result-info">
                <h4>${image.name}</h4>
                <div class="result-stats">
                    <div><span>Original Size:</span><span>${this.formatFileSize(image.size)}</span></div>
                    <div><span>Compressed Size:</span><span>${image.compressed ? this.formatFileSize(image.compressed.size) : 'Error'}</span></div>
                    <div><span>Compression:</span><span class="${compressionClass}">${compressionRatio}%</span></div>
                    ${image.compressed ? `<div><span>Quality:</span><span>${image.compressed.quality}%</span></div>` : ''}
                    ${image.compressed ? `<div><span>Dimensions:</span><span>${image.compressed.width}x${image.compressed.height}</span></div>` : ''}
                </div>
                ${image.compressed ? `
                    <button class="btn btn-primary" onclick="imageCompressor.downloadImage(${index})">
                        
                        Download
                    </button>
                ` : `
                    <div class="text-error">
                        Error: ${image.error || 'Processing failed'}
                    </div>
                `}
            </div>
        `;

        return div;
    }

    downloadImage(index) {
        const image = this.processedImages[index];
        if (!image.compressed) return;

        const link = document.createElement('a');
        link.href = image.compressed.url;
        
        const extension = image.compressed.format.split('/')[1];
        const nameWithoutExt = image.name.split('.').slice(0, -1).join('.');
        link.download = `${nameWithoutExt}_compressed.${extension}`;
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    async downloadAllAsZip() {
        const zip = new JSZip();
        
        this.processedImages.forEach((image, index) => {
            if (image.compressed) {
                const extension = image.compressed.format.split('/')[1];
                const nameWithoutExt = image.name.split('.').slice(0, -1).join('.');
                const filename = `${nameWithoutExt}_compressed.${extension}`;
                zip.file(filename, image.compressed.blob);
            }
        });

        try {
            const content = await zip.generateAsync({ type: 'blob' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(content);
            link.download = `compressed_images_${Date.now()}.zip`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (error) {
            console.error('Error creating ZIP file:', error);
            alert('Error creating ZIP file. Please try downloading images individually.');
        }
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    async registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            try {
                await navigator.serviceWorker.register('sw.js');
                console.log('Service Worker registered successfully');
            } catch (error) {
                console.log('Service Worker registration failed:', error);
            }
        }
    }
}

// Initialize the app
const imageCompressor = new ImageCompressor();

// Prevent default drag behaviors
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    document.addEventListener(eventName, preventDefaults, false);
    document.body.addEventListener(eventName, preventDefaults, false);
});

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}