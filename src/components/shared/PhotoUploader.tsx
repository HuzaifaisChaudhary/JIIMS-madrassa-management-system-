import { useState, useEffect } from 'react';
import { Camera, User, Trash2 } from 'lucide-react';

interface PhotoUploaderProps {
  currentPhoto?: string | null;
  onPhotoSelect: (filePath: string | null) => void;
  onRemovePhoto?: () => void;
  size?: 'sm' | 'lg';
}

export default function PhotoUploader({ currentPhoto, onPhotoSelect, onRemovePhoto, size = 'lg' }: PhotoUploaderProps) {
  const [preview, setPreview] = useState<string | null>(currentPhoto || null);

  // CRITICAL: Sync preview when currentPhoto prop changes (async load from edit page)
  useEffect(() => {
    setPreview(currentPhoto || null);
  }, [currentPhoto]);

  const handleSelect = async () => {
    try {
      const result = await window.electronAPI.selectFile({
        filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp'] }],
      });
      let filePath: string | null = null;
      if (typeof result === 'string') filePath = result;
      else if (result?.success && typeof result.data === 'string') filePath = result.data;
      else if (result?.filePaths?.[0]) filePath = result.filePaths[0];
      if (filePath) { setPreview(filePath); onPhotoSelect(filePath); }
    } catch (err) { console.error('Photo select error:', err); }
  };

  const handleRemove = () => {
    setPreview(null);
    onPhotoSelect(null);
    if (onRemovePhoto) onRemovePhoto();
  };

  const dim = size === 'lg' ? 'w-32 h-32' : 'w-20 h-20';

  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`${dim} rounded-xl overflow-hidden bg-gray-100 relative group border-2 border-dashed border-gray-300`}>
        {preview ? (
          <>
            <img src={`local-file://${preview}`} alt="Photo" className="w-full h-full object-cover" />
            {/* Always-visible overlay on hover with Change + Remove */}
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
              <button type="button" onClick={handleSelect} className="w-9 h-9 rounded-full bg-white/90 flex items-center justify-center shadow" title="Change photo">
                <Camera className="w-4 h-4 text-gray-700" />
              </button>
              <button type="button" onClick={handleRemove} className="w-9 h-9 rounded-full bg-white/90 flex items-center justify-center shadow" title="Remove photo">
                <Trash2 className="w-4 h-4 text-red-500" />
              </button>
            </div>
          </>
        ) : (
          <button type="button" onClick={handleSelect} className="w-full h-full flex flex-col items-center justify-center gap-1 hover:bg-gray-200 transition-colors">
            <User className="w-8 h-8 text-gray-400" />
            <span className="text-xs text-gray-400">Add Photo</span>
          </button>
        )}
      </div>
      {/* Explicit remove link below photo for clarity */}
      {preview && (
        <button type="button" onClick={handleRemove} className="text-xs text-red-500 hover:text-red-700 hover:underline flex items-center gap-1">
          <Trash2 className="w-3 h-3" /> Remove Photo
        </button>
      )}
    </div>
  );
}
