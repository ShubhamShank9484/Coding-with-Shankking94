import React, { useState, useRef, useEffect } from 'react';
import {
  Image as ImageIcon,
  Upload,
  Link as LinkIcon,
  Crop,
  RotateCw,
  Maximize2,
  Check,
  X,
  Sparkles,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Circle,
  Square,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import {
  ImageConfig,
  ImagePosition,
  ImageShape,
  ImageSize,
  CropAspect,
} from '@/types/template';

interface ImageEditorModalProps {
  initialConfig?: Partial<ImageConfig>;
  isOpen: boolean;
  onClose: () => void;
  onSave: (config: ImageConfig) => void;
  onDelete?: () => void;
  title?: string;
}

export const ImageEditorModal: React.FC<ImageEditorModalProps> = ({
  initialConfig,
  isOpen,
  onClose,
  onSave,
  onDelete,
  title = 'Configure & Edit Image',
}) => {
  const [sourceType, setSourceType] = useState<'url' | 'upload'>('url');
  const [imageUrl, setImageUrl] = useState<string>(initialConfig?.url || '');
  const [originalImageUrl, setOriginalImageUrl] = useState<string>(initialConfig?.url || '');
  const [caption, setCaption] = useState<string>(initialConfig?.caption || '');
  const [altText, setAltText] = useState<string>(initialConfig?.altText || '');
  const [position, setPosition] = useState<ImagePosition>(initialConfig?.position || 'right');
  const [shape, setShape] = useState<ImageShape>(initialConfig?.shape || 'rounded');
  const [size, setSize] = useState<ImageSize>(initialConfig?.size || 'medium');
  const [customWidth, setCustomWidth] = useState<number>(initialConfig?.customWidth || 450);
  const [cropAspect, setCropAspect] = useState<CropAspect>(initialConfig?.cropAspect || 'free');
  const [textWrap, setTextWrap] = useState<boolean>(initialConfig?.textWrap ?? (initialConfig?.position === 'left' || initialConfig?.position === 'right'));
  const [rotation, setRotation] = useState<number>(initialConfig?.rotate || 0);

  const [isCropping, setIsCropping] = useState<boolean>(false);
  const [cropBox, setCropBox] = useState({ x: 10, y: 10, width: 80, height: 80 }); // Percentages
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialConfig?.url) {
      setImageUrl(initialConfig.url);
      setOriginalImageUrl(initialConfig.url);
    }
  }, [initialConfig]);

  if (!isOpen) return null;

  // Handle local file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file (PNG, JPG, SVG, WebP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image file size exceeds the 5MB limit.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        setImageUrl(dataUrl);
        setOriginalImageUrl(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  // Rotate image by 90 degrees using an offscreen canvas
  const handleRotate = (degDelta: number) => {
    if (!imageUrl) return;
    const newRotation = (rotation + degDelta + 360) % 360;
    setRotation(newRotation);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (newRotation === 90 || newRotation === 270) {
        canvas.width = img.height;
        canvas.height = img.width;
      } else {
        canvas.width = img.width;
        canvas.height = img.height;
      }

      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((newRotation * Math.PI) / 180);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);

      const rotatedDataUrl = canvas.toDataURL('image/png');
      setImageUrl(rotatedDataUrl);
    };
    img.src = originalImageUrl;
  };

  // Apply cropping via canvas
  const applyCrop = () => {
    if (!imageUrl) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const sourceX = (cropBox.x / 100) * img.width;
      const sourceY = (cropBox.y / 100) * img.height;
      const sourceW = (cropBox.width / 100) * img.width;
      const sourceH = (cropBox.height / 100) * img.height;

      canvas.width = sourceW;
      canvas.height = sourceH;

      ctx.drawImage(img, sourceX, sourceY, sourceW, sourceH, 0, 0, sourceW, sourceH);

      const croppedDataUrl = canvas.toDataURL('image/png');
      setImageUrl(croppedDataUrl);
      setIsCropping(false);
    };
    img.src = imageUrl;
  };

  // Restore original image
  const handleRestoreOriginal = () => {
    setImageUrl(originalImageUrl);
    setRotation(0);
    setIsCropping(false);
  };

  // Aspect ratio presets update
  const handleAspectChange = (aspect: CropAspect) => {
    setCropAspect(aspect);
    if (aspect === '1:1') {
      setCropBox({ x: 20, y: 20, width: 60, height: 60 });
    } else if (aspect === '4:3') {
      setCropBox({ x: 10, y: 15, width: 80, height: 60 });
    } else if (aspect === '16:9') {
      setCropBox({ x: 10, y: 25, width: 80, height: 45 });
    } else {
      setCropBox({ x: 10, y: 10, width: 80, height: 80 });
    }
  };

  const handleSave = () => {
    if (!imageUrl.trim()) {
      alert('Please provide an image URL or upload a file.');
      return;
    }

    const config: ImageConfig = {
      url: imageUrl.trim(),
      caption: caption.trim() || undefined,
      altText: altText.trim() || undefined,
      position,
      shape,
      size,
      customWidth: size === 'custom' ? customWidth : undefined,
      rotate: rotation,
      cropAspect,
      textWrap,
    };

    onSave(config);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-4xl max-h-[92vh] overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center">
              <ImageIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">{title}</h2>
              <p className="text-[11px] text-slate-500">Positioning, responsive wrapping, crop and shape styling</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body: Left Controls, Right Preview */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
          {/* Left Column: Form Controls (7 cols) */}
          <div className="lg:col-span-7 p-6 space-y-5">
            {/* Source Toggle */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                Image Source
              </label>
              <div className="flex items-center gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setSourceType('url')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                    sourceType === 'url' ? 'bg-brand text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  <LinkIcon className="w-3.5 h-3.5" />
                  <span>Image URL</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSourceType('upload')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                    sourceType === 'upload' ? 'bg-brand text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Local File</span>
                </button>
              </div>

              {sourceType === 'url' ? (
                <div className="mt-3">
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/... or public image URL"
                    value={imageUrl}
                    onChange={(e) => {
                      setImageUrl(e.target.value);
                      setOriginalImageUrl(e.target.value);
                    }}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
                  />
                </div>
              ) : (
                <div className="mt-3">
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-3 px-4 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center justify-center gap-2 hover:bg-brand/5 transition-colors"
                  >
                    <Upload className="w-4 h-4 text-brand" />
                    <span>Choose file from device (Max 5MB)</span>
                  </button>
                </div>
              )}
            </div>

            {/* Position & Alignment */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                Layout Position
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {[
                  { pos: 'top', label: 'Top', icon: AlignCenter },
                  { pos: 'left', label: 'Left', icon: AlignLeft },
                  { pos: 'center', label: 'Center', icon: AlignCenter },
                  { pos: 'right', label: 'Right', icon: AlignRight },
                  { pos: 'bottom', label: 'Bottom', icon: AlignCenter },
                  { pos: 'full_width', label: 'Full', icon: Maximize2 },
                ].map(({ pos, label, icon: Icon }) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => {
                      setPosition(pos as ImagePosition);
                      if (pos === 'left' || pos === 'right') setTextWrap(true);
                    }}
                    className={`p-2 rounded-lg text-[11px] font-semibold flex flex-col items-center gap-1 border transition-all ${
                      position === pos
                        ? 'border-brand bg-brand/10 text-brand font-bold shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {/* Text Wrapping Toggle */}
              {(position === 'left' || position === 'right') && (
                <label className="mt-3 flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={textWrap}
                    onChange={(e) => setTextWrap(e.target.checked)}
                    className="rounded text-brand focus:ring-brand"
                  />
                  <span>Enable text wrapping around image (fluid responsive flow)</span>
                </label>
              )}
            </div>

            {/* Size & Shape Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Size Preset */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Image Size
                </label>
                <select
                  value={size}
                  onChange={(e) => setSize(e.target.value as ImageSize)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand font-medium"
                >
                  <option value="small">Small (approx 250px)</option>
                  <option value="medium">Medium (approx 450px)</option>
                  <option value="large">Large (approx 700px)</option>
                  <option value="full">Full Width (100%)</option>
                  <option value="custom">Custom Width</option>
                </select>

                {size === 'custom' && (
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      type="number"
                      min={100}
                      max={1200}
                      value={customWidth}
                      onChange={(e) => setCustomWidth(Number(e.target.value))}
                      className="w-24 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                    <span className="text-xs text-slate-500">px width</span>
                  </div>
                )}
              </div>

              {/* Shape Style */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Corner Styling
                </label>
                <div className="flex items-center gap-2">
                  {[
                    { shapeKey: 'rounded', label: 'Rounded', icon: Square },
                    { shapeKey: 'circular', label: 'Circular', icon: Circle },
                    { shapeKey: 'standard', label: 'Straight', icon: Square },
                  ].map(({ shapeKey, label, icon: Icon }) => (
                    <button
                      key={shapeKey}
                      type="button"
                      onClick={() => setShape(shapeKey as ImageShape)}
                      className={`flex-1 py-2 px-2 text-xs rounded-lg font-semibold flex items-center justify-center gap-1 border transition-all ${
                        shape === shapeKey
                          ? 'border-brand bg-brand/10 text-brand font-bold shadow-xs'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Crop & Rotate Tools */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Crop className="w-4 h-4 text-brand" />
                  <span>Crop & Orientation</span>
                </span>
                {rotation !== 0 && (
                  <button
                    type="button"
                    onClick={handleRestoreOriginal}
                    className="text-[11px] text-amber-600 dark:text-amber-400 hover:underline font-semibold"
                  >
                    Reset Changes
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                {/* Crop aspect buttons */}
                <button
                  type="button"
                  onClick={() => {
                    setIsCropping(!isCropping);
                    handleAspectChange('free');
                  }}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors ${
                    isCropping
                      ? 'bg-brand text-white border-brand'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {isCropping ? 'Active Cropping' : 'Enable Crop'}
                </button>

                {isCropping && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleAspectChange('1:1')}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono border ${cropAspect === '1:1' ? 'bg-brand/20 border-brand text-brand' : 'border-slate-300 dark:border-slate-700 text-slate-600'}`}
                    >
                      1:1
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAspectChange('4:3')}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono border ${cropAspect === '4:3' ? 'bg-brand/20 border-brand text-brand' : 'border-slate-300 dark:border-slate-700 text-slate-600'}`}
                    >
                      4:3
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAspectChange('16:9')}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono border ${cropAspect === '16:9' ? 'bg-brand/20 border-brand text-brand' : 'border-slate-300 dark:border-slate-700 text-slate-600'}`}
                    >
                      16:9
                    </button>
                    <button
                      type="button"
                      onClick={applyCrop}
                      className="ml-auto px-3 py-1 rounded-md bg-emerald-600 text-white text-[11px] font-bold flex items-center gap-1 shadow-xs hover:brightness-105"
                    >
                      <Check className="w-3 h-3" />
                      <span>Apply Crop</span>
                    </button>
                  </>
                )}

                {/* Rotate Button */}
                <button
                  type="button"
                  onClick={() => handleRotate(90)}
                  title="Rotate 90 degrees clockwise"
                  className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1 text-[11px]"
                >
                  <RotateCw className="w-3.5 h-3.5 text-slate-500" />
                  <span>Rotate 90°</span>
                </button>
              </div>
            </div>

            {/* Caption & Alt Text */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Caption (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Figure 1: Component Architecture"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Alt Text (Accessibility)
                </label>
                <input
                  type="text"
                  placeholder="Descriptive image summary for screen readers"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>
            </div>
          </div>

          {/* Right Column: Live Responsive Preview (5 cols) */}
          <div className="lg:col-span-5 p-6 bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-brand" />
              <span>Live Image Preview</span>
            </span>

            {imageUrl ? (
              <div className="w-full flex flex-col items-center justify-center space-y-3">
                <div
                  className={`overflow-hidden transition-all duration-200 border border-slate-300 dark:border-slate-700 shadow-md ${
                    shape === 'circular'
                      ? 'rounded-full aspect-square w-48 h-48'
                      : shape === 'rounded'
                      ? 'rounded-2xl max-w-full'
                      : 'rounded-none max-w-full'
                  }`}
                  style={{
                    maxWidth: size === 'small' ? '220px' : size === 'medium' ? '320px' : size === 'custom' ? `${customWidth}px` : '100%',
                  }}
                >
                  <img
                    src={imageUrl}
                    alt={altText || 'Preview'}
                    className={`w-full h-auto object-cover ${shape === 'circular' ? 'w-full h-full' : ''}`}
                  />
                </div>

                {caption && (
                  <p className="text-[11px] italic text-slate-500 text-center max-w-xs">
                    {caption}
                  </p>
                )}

                <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                  <span>Pos: {position}</span>
                  <span>•</span>
                  <span>Shape: {shape}</span>
                  <span>•</span>
                  <span>Size: {size}</span>
                </div>
              </div>
            ) : (
              <div className="text-center p-8 text-slate-400 space-y-2">
                <ImageIcon className="w-12 h-12 mx-auto stroke-1 opacity-50 text-slate-400" />
                <p className="text-xs">No image URL or uploaded file yet.</p>
                <p className="text-[10px] text-slate-500">Provide an image source on the left to view preview.</p>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            {onDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete();
                  onClose();
                }}
                className="text-xs text-red-600 hover:text-red-700 font-bold flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove Image</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSave} leftIcon={<Check className="w-4 h-4" />}>
              Save Image Placement
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
