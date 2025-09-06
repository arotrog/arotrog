import React, { useState, useEffect, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import ChatSidebar from './components/ChatSidebar';
import ChatView from './components/ChatView';
import UpscaleView from './components/UpscaleView';
import type { Chat } from './types';
import { generateImageFromText, editImageWithText } from './services/geminiService';
import { getBase64Parts } from './utils/fileUtils';

type View = 'generate' | 'upscale';

// Расширяем window для доступа к Telegram Web App API
declare global {
  interface Window {
    Telegram: {
      WebApp: any;
    };
  }
}

const App: React.FC = () => {
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [currentView, setCurrentView] = useState<View>('generate');

  useEffect(() => {
    // Интеграция с Telegram Web App
    if (window.Telegram && window.Telegram.WebApp) {
      const tg = window.Telegram.WebApp;
      tg.ready(); // Сообщаем Telegram, что приложение готово
      tg.expand(); // Раскрываем приложение на всю высоту

      // Адаптация темы
      document.body.style.backgroundColor = tg.themeParams.bg_color || '#111827';
      document.body.style.color = tg.themeParams.text_color || '#f9fafb';
    }

    try {
      const savedChats = localStorage.getItem('ai-image-chats');
      if (savedChats) {
        const parsedChats = JSON.parse(savedChats);
        setChats(parsedChats);
        if (parsedChats.length > 0) {
          setActiveChatId(parsedChats[0].id);
        }
      }
    } catch (error) {
      console.error("Failed to load chats from localStorage:", error);
      localStorage.removeItem('ai-image-chats');
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('ai-image-chats', JSON.stringify(chats));
    } catch (error) {
        console.error("Failed to save chats to localStorage:", error);
    }
  }, [chats]);

  const handleNewChat = useCallback(() => {
    const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user;
    const chatTitle = tgUser ? `Чат с ${tgUser.first_name}` : `Новый чат ${chats.length + 1}`;

    const newChat: Chat = {
      id: uuidv4(),
      title: chatTitle,
      history: [],
      createdAt: new Date().toISOString(),
    };
    setChats(prev => [newChat, ...prev]);
    setActiveChatId(newChat.id);
    setIsSidebarOpen(false); // Close sidebar on mobile
  }, [chats.length]);

  const handleSelectChat = useCallback((id: string) => {
    setActiveChatId(id);
    setIsSidebarOpen(false); // Close sidebar on mobile
  }, []);
  
  const handleDeleteChat = useCallback((id: string) => {
    setChats(prev => {
        const newChats = prev.filter(chat => chat.id !== id);
        if (activeChatId === id) {
            setActiveChatId(newChats.length > 0 ? newChats[0].id : null);
        }
        return newChats;
    });
  }, [activeChatId]);

  const handleGenerate = async (
    prompt: string, 
    sourceImage: string | null, 
    outputMimeType: 'image/jpeg' | 'image/png',
    aspectRatio: '1:1' | '9:16' | '16:9' | '3:4' | '4:3'
    ) => {
    if (!activeChatId && currentView === 'generate') return;

    try {
      let newImageBase64: string;
      const imageToEdit = sourceImage;

      if (imageToEdit) {
        const { mimeType, data } = getBase64Parts(imageToEdit);
        newImageBase64 = await editImageWithText(prompt, data, mimeType);
      } else {
        newImageBase64 = await generateImageFromText(prompt, outputMimeType, aspectRatio);
      }
      
      const newHistoryItem = {
        id: uuidv4(),
        prompt,
        image: `data:image/${outputMimeType.split('/')[1]};base64,${newImageBase64}`,
      };

      setChats(prev => prev.map(chat => 
        chat.id === activeChatId 
          ? { ...chat, history: [...chat.history, newHistoryItem] } 
          : chat
      ));
    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : 'Произошла неизвестная ошибка во время генерации.';
      throw new Error(`Ошибка генерации: ${errorMessage}`);
    }
  };
  
  const handleViewChange = (view: View) => {
    setCurrentView(view);
    setIsSidebarOpen(false); // Close sidebar on mobile
  };

  const activeChat = chats.find(chat => chat.id === activeChatId);

  return (
    <div className="flex h-screen font-sans overflow-hidden">
      <ChatSidebar 
        chats={chats}
        activeChatId={activeChatId}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        currentView={currentView}
        onViewChange={handleViewChange}
      />
      <main className="flex-1 bg-gray-900 text-gray-100 flex flex-col relative">
          {currentView === 'generate' ? (
            <ChatView
              key={activeChatId} // Force re-mount on chat change to reset state
              chat={activeChat}
              onGenerate={handleGenerate}
              onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
              onNewChat={handleNewChat}
            />
          ) : (
            <UpscaleView 
              onToggleSidebar={() => setIsSidebarOpen(prev => !prev)} 
            />
          )}
      </main>
    </div>
  );
};

export default App;