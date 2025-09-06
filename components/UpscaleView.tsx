import React, { useState, useRef } from 'react';
import { MenuIcon, UploadIcon, DownloadIcon, CloseIcon } from './Icons';
import Spinner from './Spinner';
import Alert from './Alert';
import { fileToBase64, getBase64Parts } from '../utils/fileUtils';
import { upscaleImage, UpscaleFactor } from '../services/geminiService';

interface UpscaleViewProps {
  onToggleSidebar: () => void;
}

const upscaleFactors: { value: number; label: UpscaleFactor }[] = [
  { value: 0, label: 'x1.5' },
  { value: 1, label: 'x2' },
  { value: 2, label: 'x4' },
  { value: 3, label: 'x8' },
];

const UpscaleView: React.FC<UpscaleViewProps> = ({ onToggleSidebar }) => {
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [upscaledImage, setUpscaledImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [upscaleFactorIndex, setUpscaleFactorIndex] = useState(1); // Default to x2
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      try {
        setError(null);
        setSourceImage(null);
        setUpscaledImage(null);
        const dataUrl = await fileToBase64(file);
        setSourceImage(dataUrl);
      } catch (err) {
        setError('Не удалось прочитать файл изображения.');
      }
    } else if (file) {
      setError('Пожалуйста, выберите корректный файл изображения (jpg, png, webp).');
    }
    event.target.value = '';
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  const handleUpscale = async () => {
    if (!sourceImage || isLoading) return;
    setIsLoading(true);
    setError(null);
    setUpscaledImage(null);

    try {
      const { mimeType, data } = getBase64Parts(sourceImage);
      const selectedFactor = upscaleFactors[upscaleFactorIndex].label;
      const upscaledData = await upscaleImage(data, mimeType, selectedFactor);
      setUpscaledImage(`data:${mimeType};base64,${upscaledData}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Произошла неизвестная ошибка при улучшении.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (!upscaledImage) return;
    const link = document.createElement('a');
    link.href = upscaledImage;
    const fileExtension = getBase64Parts(upscaledImage).mimeType.split('/')[1] || 'png';
    link.download = `upscaled_image_${upscaleFactors[upscaleFactorIndex].label}.${fileExtension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const handleReset = () => {
      setSourceImage(null);
      setUpscaledImage(null);
      setError(null);
      setIsLoading(false);
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center p-4 bg-gray-800/50 border-b border-gray-700">
        <button onClick={onToggleSidebar} className="p-2 -ml-2 mr-2 text-gray-400 hover:text-white md:hidden">
          <MenuIcon className="w-6 h-6" />
        </button>
        <h2 className="text-lg font-semibold truncate">Апскейл Изображений</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 md:p-6">
        <div className="max-w-4xl mx-auto">
          {error && <Alert message={error} onClose={() => setError(null)} />}

          {!sourceImage && (
            <div className="mt-4 flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-gray-700 rounded-lg">
              <UploadIcon className="w-16 h-16 text-gray-500" />
              <p className="mt-4 text-lg text-gray-400">Загрузите изображение для улучшения</p>
              <p className="mt-2 text-sm text-gray-500">AI увеличит его разрешение и детализацию.</p>
              <button
                onClick={triggerFileUpload}
                className="mt-6 px-6 py-3 bg-purple-600 text-white font-bold rounded-lg shadow-lg hover:bg-purple-700 transition-colors"
              >
                Выбрать файл
              </button>
            </div>
          )}

          {sourceImage && (
            <div className="mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="text-center">
                    <h3 className="text-lg font-semibold text-gray-400 mb-2">До</h3>
                    <div className="relative aspect-square bg-gray-800 rounded-lg overflow-hidden">
                        <img src={sourceImage} alt="Исходное" className="w-full h-full object-contain" />
                    </div>
                </div>
                <div className="text-center">
                    <h3 className="text-lg font-semibold text-gray-400 mb-2">После</h3>
                    <div className="relative aspect-square bg-gray-800 rounded-lg overflow-hidden flex items-center justify-center">
                        {isLoading && <Spinner />}
                        {upscaledImage && <img src={upscaledImage} alt="Улучшенное" className="w-full h-full object-contain" />}
                        {!isLoading && !upscaledImage && <p className="text-gray-500">Здесь будет результат</p>}
                    </div>
                </div>
              </div>

              <div className="mt-6 flex flex-col items-center justify-center gap-4">
                <div className="w-full max-w-xs">
                    <label htmlFor="upscale-slider" className="block text-center text-sm font-medium text-gray-400 mb-2">
                        Кратность апскейла: <span className="font-bold text-purple-400">{upscaleFactors[upscaleFactorIndex].label}</span>
                    </label>
                    <input
                        id="upscale-slider"
                        type="range"
                        min="0"
                        max={upscaleFactors.length - 1}
                        step="1"
                        value={upscaleFactorIndex}
                        onChange={(e) => setUpscaleFactorIndex(parseInt(e.target.value, 10))}
                        className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer range-lg accent-purple-500"
                        disabled={isLoading}
                    />
                </div>
                <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-4">
                    <button
                      onClick={handleUpscale}
                      disabled={isLoading}
                      className="w-full sm:w-auto px-8 py-4 bg-purple-600 text-white font-bold rounded-lg shadow-lg hover:bg-purple-700 transition-colors disabled:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                    >
                      {isLoading ? 'Улучшение...' : 'Улучшить качество'}
                    </button>
                    {upscaledImage && 
                        <button
                            onClick={handleDownload}
                            className="w-full sm:w-auto px-6 py-3 bg-green-600 text-white font-bold rounded-lg shadow-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                        >
                            <DownloadIcon className="w-5 h-5" />
                            Скачать
                        </button>
                    }
                     <button
                        onClick={handleReset}
                        className="w-full sm:w-auto px-6 py-3 bg-gray-600 text-white font-bold rounded-lg shadow-lg hover:bg-gray-700 transition-colors flex items-center justify-center gap-2"
                     >
                        <CloseIcon className="w-5 h-5"/>
                        Сбросить
                    </button>
                </div>
              </div>
            </div>
          )}

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
          />
        </div>
      </div>
    </div>
  );
};

export default UpscaleView;