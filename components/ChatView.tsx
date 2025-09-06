import React, { useState, useRef, useEffect } from 'react';
import type { Chat } from '../types';
import HistoryItem from './HistoryItem';
import Spinner from './Spinner';
import Alert from './Alert';
import { PaperclipIcon, MenuIcon, CloseIcon, PlusIcon } from './Icons';
import { fileToBase64 } from '../utils/fileUtils';

interface ChatViewProps {
  chat: Chat | undefined;
  onGenerate: (
      prompt: string, 
      sourceImage: string | null, 
      outputMimeType: 'image/jpeg' | 'image/png',
      aspectRatio: '1:1' | '9:16' | '16:9' | '3:4' | '4:3'
    ) => Promise<void>;
  onToggleSidebar: () => void;
  onNewChat: () => void;
}

const ChatView: React.FC<ChatViewProps> = ({ chat, onGenerate, onToggleSidebar, onNewChat }) => {
  const [prompt, setPrompt] = useState('');
  const [imageToEdit, setImageToEdit] = useState<string | null>(null);
  const [outputMimeType, setOutputMimeType] = useState<'image/jpeg' | 'image/png'>('image/jpeg');
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '9:16' | '16:9' | '3:4' | '4:3'>('1:1');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatHistoryRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (chatHistoryRef.current) {
      chatHistoryRef.current.scrollTop = chatHistoryRef.current.scrollHeight;
    }
  }, [chat?.history]);

  const handleEditRequest = (image: string) => {
    setImageToEdit(image);
    formRef.current?.scrollIntoView({ behavior: 'smooth' });
    formRef.current?.querySelector('textarea')?.focus();
  };

  const handleEnhanceRequest = async (image: string) => {
    if (isLoading) return;
    setIsLoading(true);
    setError(null);
    try {
      const enhancePrompt = "Улучши качество, повысь детализацию этого изображения. Сделай его более четким и профессиональным.";
      await onGenerate(enhancePrompt, image, 'image/jpeg', '1:1'); // Соотношение сторон игнорируется при редактировании
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Произошла неизвестная ошибка при улучшении.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      try {
        const dataUrl = await fileToBase64(file);
        setImageToEdit(dataUrl);
        setError(null);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);
    try {
      await onGenerate(prompt, imageToEdit, outputMimeType, aspectRatio);
      setPrompt('');
      setImageToEdit(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Произошла неизвестная ошибка.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const isEditing = !!imageToEdit;

  if (!chat) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-4 relative">
         <button onClick={onToggleSidebar} className="absolute top-4 left-4 p-2 text-gray-400 hover:text-white md:hidden">
            <MenuIcon className="w-6 h-6" />
        </button>
        <h1 className="text-4xl font-bold text-gray-400">AI Генератор</h1>
        <p className="mt-4 text-lg text-gray-500">Создайте новый чат, чтобы начать творить.</p>
        <button
          onClick={onNewChat}
          className="mt-8 flex items-center justify-center px-6 py-3 bg-purple-600 rounded-lg hover:bg-purple-700 transition-colors text-white font-semibold shadow-lg"
        >
          <PlusIcon className="w-5 h-5 mr-2" />
          Новый чат
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center p-4 bg-gray-800/50 border-b border-gray-700 md:hidden">
          <button onClick={onToggleSidebar} className="p-2 -ml-2 mr-2 text-gray-400 hover:text-white">
              <MenuIcon className="w-6 h-6" />
          </button>
          <h2 className="text-lg font-semibold truncate">{chat.title}</h2>
      </div>

      <div ref={chatHistoryRef} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-8">
        {chat.history.map((item) => (
          <HistoryItem 
            key={item.id} 
            item={item} 
            onEdit={handleEditRequest}
            onEnhance={handleEnhanceRequest}
          />
        ))}
         {isLoading && chat.history.length === 0 && (
              <div className="flex flex-col items-center justify-center text-gray-500 h-full">
                <Spinner />
                <p className="mt-4 text-lg animate-pulse">ИИ рисует ваше видение...</p>
              </div>
         )}
      </div>
      <div className="p-4 bg-gray-800/50 border-t border-gray-700">
        <div className="max-w-4xl mx-auto">
          {error && <Alert message={error} onClose={() => setError(null)} />}
          <form ref={formRef} onSubmit={handleSubmit} className="mt-2">
            <div className="flex flex-wrap items-center gap-4 md:gap-6 mb-3">
              <div>
                <label htmlFor="file-format" className="block text-sm font-medium text-gray-400 mb-1">
                  Формат
                </label>
                <select 
                  id="file-format"
                  value={outputMimeType} 
                  onChange={e => setOutputMimeType(e.target.value as 'image/jpeg' | 'image/png')}
                  className="bg-gray-700 text-gray-200 rounded-md py-2 px-3 focus:ring-purple-500 focus:border-purple-500"
                  disabled={isLoading}
                >
                  <option value="image/jpeg">JPEG</option>
                  <option value="image/png">PNG</option>
                </select>
              </div>
              <div>
                <label htmlFor="aspect-ratio" className="block text-sm font-medium text-gray-400 mb-1">
                  Соотношение сторон
                </label>
                <select 
                  id="aspect-ratio"
                  value={aspectRatio} 
                  onChange={e => setAspectRatio(e.target.value as '1:1' | '9:16' | '16:9' | '3:4' | '4:3')}
                  className="bg-gray-700 text-gray-200 rounded-md py-2 px-3 focus:ring-purple-500 focus:border-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={isLoading || isEditing}
                  title={isEditing ? "Нельзя изменить соотношение сторон при редактировании" : ""}
                >
                  <option value="1:1">1:1 (Квадрат)</option>
                  <option value="9:16">9:16 (Портрет)</option>
                  <option value="16:9">16:9 (Пейзаж)</option>
                  <option value="3:4">3:4</option>
                  <option value="4:3">4:3</option>
                </select>
              </div>
            </div>
            
            {imageToEdit && (
              <div className="mb-3 relative w-24 h-24 rounded-lg overflow-hidden border-2 border-purple-500 group">
                  <img src={imageToEdit} alt="Предпросмотр для редактирования" className="w-full h-full object-cover" />
                  <button 
                      type="button" 
                      onClick={() => setImageToEdit(null)}
                      className="absolute top-1 right-1 p-1 rounded-full bg-black/50 text-white hover:bg-black/80 transition-all opacity-0 group-hover:opacity-100"
                      title="Убрать изображение"
                  >
                      <CloseIcon className="w-4 h-4" />
                  </button>
              </div>
            )}

            <div className="relative">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={isEditing ? "Опишите ваши правки..." : "например, Робот, держащий красный скейтборд"}
                className="w-full h-28 p-4 pr-32 bg-gray-800 border-2 border-gray-700 rounded-lg text-lg text-gray-200 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-300 resize-none"
                aria-label="Запрос для изображения"
                disabled={isLoading}
              />
              <div className="absolute top-3 right-3 md:top-4 md:right-4 flex flex-col space-y-2">
                  <button
                    type="button"
                    onClick={triggerFileUpload}
                    className="text-gray-400 hover:text-purple-400 transition-colors"
                    aria-label="Загрузить изображение"
                    title="Загрузить изображение"
                    disabled={isLoading}
                  >
                    <PaperclipIcon className="w-7 h-7" />
                  </button>
              </div>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
              />
              <button
                type="submit"
                disabled={!prompt.trim() || isLoading}
                className="absolute bottom-3 right-3 md:bottom-4 md:right-4 px-4 py-2 md:px-6 bg-purple-600 text-white font-bold rounded-lg shadow-lg hover:bg-purple-700 transition-all duration-300 disabled:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'Генерация...' : (isEditing ? 'Изменить' : 'Создать')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ChatView;