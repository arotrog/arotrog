import React from 'react';
import type { HistoryItem as HistoryItemType } from '../types';
import { DownloadIcon, PencilIcon, UpscaleIcon } from './Icons';
import Spinner from './Spinner';

interface HistoryItemProps {
    item: HistoryItemType;
    onEdit: (image: string) => void;
    onEnhance: (image: string) => void;
}

const HistoryItem: React.FC<HistoryItemProps> = ({ item, onEdit, onEnhance }) => {
    
    const handleSave = () => {
        if (!item.image) return;
        const link = document.createElement('a');
        link.href = item.image;
        const fileExtension = item.image.startsWith('data:image/png') ? 'png' : 'jpeg';
        link.download = `ai_image_${item.id.substring(0, 8)}.${fileExtension}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const actionButtonClasses = "p-2 rounded-full bg-gray-700/50 hover:bg-gray-600/70 text-gray-300 hover:text-white transition-all duration-200 backdrop-blur-sm";
    const iconClasses = "w-5 h-5";

    return (
        <div className="max-w-4xl mx-auto">
            <div className="p-4 bg-gray-800 rounded-lg">
                <p className="text-gray-300 mb-4">{item.prompt}</p>
                <div className="aspect-w-1 aspect-h-1 bg-gray-900 rounded-md flex items-center justify-center relative group">
                    {item.image ? (
                        <>
                            <img src={item.image} alt="Сгенерированное изображение" className="w-full h-full object-contain rounded-md" />
                            <div className="absolute bottom-3 right-3 flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                <button onClick={handleSave} className={actionButtonClasses} title="Сохранить">
                                    <DownloadIcon className={iconClasses} />
                                </button>
                                <button onClick={() => onEdit(item.image)} className={actionButtonClasses} title="Изменить">
                                    <PencilIcon className={iconClasses} />
                                </button>
                                <button onClick={() => onEnhance(item.image)} className={actionButtonClasses} title="Улучшить">
                                    <UpscaleIcon className={iconClasses} />
                                </button>
                            </div>
                        </>
                    ) : (
                       <div className="flex flex-col items-center justify-center text-gray-500">
                           <Spinner/>
                           <p className="mt-2">Генерация...</p>
                       </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default HistoryItem;