import React from 'react';
import type { Chat } from '../types';
import { PlusIcon, TrashIcon, CloseIcon, SparklesIcon, UpscaleIcon } from './Icons';

type View = 'generate' | 'upscale';

interface ChatSidebarProps {
  chats: Chat[];
  activeChatId: string | null;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onDeleteChat: (id: string) => void;
  isOpen: boolean;
  onClose: () => void;
  currentView: View;
  onViewChange: (view: View) => void;
}

const ChatSidebar: React.FC<ChatSidebarProps> = ({ 
    chats, 
    activeChatId, 
    onNewChat, 
    onSelectChat, 
    onDeleteChat, 
    isOpen, 
    onClose,
    currentView,
    onViewChange
}) => {
    
    const handleDelete = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        if(window.confirm('Вы уверены, что хотите удалить этот чат?')) {
            onDeleteChat(id);
        }
    }

    const navButtonClasses = (view: View) => 
        `flex items-center w-full px-3 py-3 text-left text-sm rounded-lg transition-colors font-medium ${
            currentView === view ? 'bg-gray-700 text-white' : 'text-gray-300 hover:bg-gray-700/50 hover:text-white'
        }`;

    return (
        <>
            {/* Overlay for mobile */}
            <div 
                className={`fixed inset-0 bg-black/60 z-20 md:hidden transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                onClick={onClose}
                aria-hidden="true"
            ></div>

            <aside className={`w-64 bg-gray-800 text-gray-200 flex flex-col p-2 transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 fixed inset-y-0 left-0 z-30 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="flex justify-between items-center mb-4 md:hidden">
                    <h2 className="text-lg font-semibold px-2">Меню</h2>
                    <button onClick={onClose} className="p-2 text-gray-400 hover:text-white">
                        <CloseIcon className="w-6 h-6" />
                    </button>
                </div>

                {/* Main Navigation */}
                <div className="px-1 space-y-1">
                    <button className={navButtonClasses('generate')} onClick={() => onViewChange('generate')}>
                        <SparklesIcon className="w-5 h-5 mr-3" />
                        Генерация Изображений
                    </button>
                     <button className={navButtonClasses('upscale')} onClick={() => onViewChange('upscale')}>
                        <UpscaleIcon className="w-5 h-5 mr-3" />
                        Апскейл Изображений
                    </button>
                </div>
                
                {/* Chat History Section - only for 'generate' view */}
                {currentView === 'generate' && (
                    <>
                        <hr className="my-3 border-gray-700" />
                        <button
                            onClick={onNewChat}
                            className="flex items-center justify-center w-full px-4 py-3 mb-2 bg-purple-600 rounded-lg hover:bg-purple-700 transition-colors"
                        >
                            <PlusIcon className="w-5 h-5 mr-2" />
                            Новый чат
                        </button>
                        <div className="flex-1 overflow-y-auto">
                            <h3 className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">История</h3>
                            <nav>
                                <ul>
                                    {chats.map(chat => (
                                        <li key={chat.id}>
                                            <a
                                                href="#"
                                                onClick={(e) => { e.preventDefault(); onSelectChat(chat.id); }}
                                                className={`flex items-center justify-between w-full px-3 py-2 text-left text-sm rounded-md transition-colors ${
                                                    activeChatId === chat.id ? 'bg-gray-700' : 'hover:bg-gray-700/50'
                                                }`}
                                            >
                                                <span className="truncate flex-1 pr-2">{chat.title}</span>
                                                <button onClick={(e) => handleDelete(e, chat.id)} className="text-gray-500 hover:text-red-400 p-1 flex-shrink-0">
                                                  <TrashIcon className="w-4 h-4"/>
                                                </button>
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </nav>
                        </div>
                    </>
                )}
            </aside>
        </>
    );
};

export default ChatSidebar;