import React, { useState, useRef, useEffect } from 'react';
import {
  Check,
  ChevronDown,
  Image as ImageIcon,
  Pencil,
  Plus,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  CardTemplate,
  DEFAULT_CARD_TEMPLATE_ID,
  getCardTemplate,
  useCardTemplates,
} from '../lib/cardTemplates';
import { FarmerRecord } from '../types';
import { CustomDesignModal } from './CustomDesignModal';
import { useLanguage } from '../i18n';

interface BackgroundSelectorProps {
  selectedTemplateId: string;
  onChange: (templateId: string) => void;
  previewRecord?: FarmerRecord;
  showQuickCustomButton?: boolean;
  disabled?: boolean;
}

export const BackgroundSelector: React.FC<BackgroundSelectorProps> = ({
  selectedTemplateId,
  onChange,
  previewRecord,
  showQuickCustomButton = false,
  disabled = false,
}) => {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<CardTemplate | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { all: allTemplates, builtIn: builtInTemplates, custom: customTemplates } =
    useCardTemplates();
  const selectedTemplate = getCardTemplate(selectedTemplateId);

  useEffect(() => {
    if (disabled) {
      setIsOpen(false);
    }
  }, [disabled]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (templateId: string) => {
    onChange(templateId);
    setIsOpen(false);
  };

  const openCreateCustom = () => {
    setIsOpen(false);
    setEditingTemplate(null);
    setIsCustomModalOpen(true);
  };

  const openEditCustom = (template: CardTemplate) => {
    setIsOpen(false);
    setEditingTemplate(template);
    setIsCustomModalOpen(true);
  };

  const renderTemplateRow = (template: CardTemplate) => {
    const isSelected = template.id === selectedTemplate?.id;

    return (
      <div
        key={template.id}
        role="option"
        tabIndex={0}
        aria-selected={isSelected}
        onClick={() => handleSelect(template.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSelect(template.id);
          }
        }}
        className={`w-full flex items-center gap-3 px-3 py-2 text-left transition cursor-pointer ${
          isSelected ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200' : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
        }`}
      >
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <img
            src={template.frontUrl}
            alt={`${template.name} ${t.common.front}`}
            title={t.backgroundSelector.frontSideTitle}
            className={`w-14 h-[35px] rounded object-cover bg-white border shadow-sm ${
              isSelected ? 'border-emerald-500 ring-1 ring-emerald-500/30' : 'border-slate-200 dark:border-slate-700'
            }`}
          />
          {template.hasSeparateBack && (
            <img
              src={template.backUrl}
              alt={`${template.name} ${t.common.back}`}
              title={t.backgroundSelector.backSideTitle}
              className={`w-14 h-[35px] rounded object-cover bg-white border shadow-sm ${
                isSelected ? 'border-emerald-500 ring-1 ring-emerald-500/30' : 'border-slate-200 dark:border-slate-700'
              }`}
            />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-sm font-bold truncate">{template.name}</span>
            {template.isCustom && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold uppercase tracking-wide flex-shrink-0">
                {t.common.custom}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          {template.isCustom && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openEditCustom(template);
              }}
              title={t.backgroundSelector.editCustomTitle}
              aria-label={`${t.common.edit} ${template.name}`}
              className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-100/70 dark:hover:bg-emerald-950 transition cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          )}
          {isSelected && <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full space-y-2">
      <div className="flex items-center gap-2 w-full">
        <span className="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap flex items-center gap-1.5">
          <ImageIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>{t.backgroundSelector.cardDesignLabel}</span>
        </span>

        <div ref={containerRef} className="relative flex-1 min-w-0 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => !disabled && setIsOpen((prev) => !prev)}
            disabled={disabled || allTemplates.length === 0}
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-label={t.backgroundSelector.selectAria}
            className={`w-full flex items-center justify-between gap-2.5 bg-white dark:bg-slate-800 border rounded-lg px-2.5 py-2 transition text-left cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
              isOpen
                ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                : 'border-slate-200 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-500'
            }`}
          >
            {selectedTemplate ? (
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <img
                  src={selectedTemplate.frontUrl}
                  alt={selectedTemplate.name}
                  className="w-10 h-[25px] rounded border border-slate-200 dark:border-slate-700 object-cover bg-white flex-shrink-0 shadow-sm"
                />
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                  {selectedTemplate.name}
                </span>
                {selectedTemplate.isCustom && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold uppercase flex-shrink-0">
                    {t.common.custom}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-sm text-slate-400">{t.backgroundSelector.noTemplatesFound}</span>
            )}

            <ChevronDown
              className={`w-4 h-4 text-slate-400 flex-shrink-0 transition-transform duration-150 ${
                isOpen ? 'rotate-180 text-emerald-600 dark:text-emerald-400' : ''
              }`}
            />
          </button>

          {selectedTemplate?.isCustom && !showQuickCustomButton && (
            <button
              type="button"
              onClick={() => openEditCustom(selectedTemplate)}
              disabled={disabled}
              title={t.backgroundSelector.editCurrentCustomTitle}
              aria-label={t.backgroundSelector.editCurrentCustomTitle}
              className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-slate-700 disabled:opacity-60 disabled:cursor-not-allowed text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300 transition flex-shrink-0 cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
            </button>
          )}

          {isOpen && allTemplates.length > 0 && (
            <div
              role="listbox"
              aria-label={t.backgroundSelector.selectAria}
              className="absolute top-full mt-1.5 z-40 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden left-0 right-0 sm:left-auto sm:right-0 sm:w-80 flex flex-col"
            >
              {/* Upload Custom Design Quick CTA */}
              <div className="p-2 bg-emerald-50/70 dark:bg-emerald-950/50 border-b border-emerald-100 dark:border-emerald-900/60">
                <button
                  type="button"
                  onClick={openCreateCustom}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-bold shadow-sm transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.backgroundSelector.uploadCustomDesignBtn}</span>
                </button>
              </div>

              <div className="py-1.5 max-h-72 overflow-y-auto">
                {customTemplates.length > 0 && (
                  <div>
                    <div className="px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{t.backgroundSelector.yourCustomDesigns}</span>
                    </div>
                    {customTemplates.map(renderTemplateRow)}
                    <div className="my-1.5 border-t border-slate-100 dark:border-slate-800" />
                    <div className="px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      {t.backgroundSelector.builtInDesigns}
                    </div>
                  </div>
                )}

                {builtInTemplates.map(renderTemplateRow)}
              </div>
            </div>
          )}
        </div>
      </div>

      {showQuickCustomButton && (
        <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={openCreateCustom}
            disabled={disabled}
            className="flex-1 py-2 px-3 rounded-lg bg-emerald-50/80 dark:bg-emerald-950/50 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50 disabled:opacity-60 disabled:cursor-not-allowed text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800 text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span>
              {customTemplates.length > 0
                ? t.backgroundSelector.uploadAnotherCustom
                : t.backgroundSelector.useOwnCustom}
            </span>
          </button>

          {selectedTemplate?.isCustom && (
            <button
              type="button"
              onClick={() => openEditCustom(selectedTemplate)}
              disabled={disabled}
              className="py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-60 disabled:cursor-not-allowed text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold transition flex items-center gap-1 cursor-pointer"
              title={t.backgroundSelector.editSelectedCustomTitle}
            >
              <Pencil className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>{t.common.edit}</span>
            </button>
          )}
        </div>
      )}

      <CustomDesignModal
        isOpen={isCustomModalOpen}
        onClose={() => setIsCustomModalOpen(false)}
        editingTemplate={editingTemplate}
        previewRecord={previewRecord}
        onSaveSuccess={(saved) => {
          onChange(saved.id);
        }}
        onDeleted={(deletedId) => {
          if (selectedTemplateId === deletedId) {
            onChange(DEFAULT_CARD_TEMPLATE_ID);
          }
        }}
      />
    </div>
  );
};
