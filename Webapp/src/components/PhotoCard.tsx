import React, { useRef } from 'react';
import { UserCheck, Image as ImageIcon, Crop, Upload, Sparkles } from 'lucide-react';
import { PhotoTransform } from '../types';
import { useLanguage } from '../i18n';

interface PhotoCardProps {
  photoUrl?: string;
  rawPhotoUrl?: string;
  photoTransform?: PhotoTransform;
  disabled?: boolean;
  onOpenEditor: () => void;
  onPhotoUploaded: (rawUrl: string) => void;
  onResetToOriginal?: () => void;
}

export const PhotoCard: React.FC<PhotoCardProps> = ({
  photoUrl,
  rawPhotoUrl,
  photoTransform,
  disabled = false,
  onOpenEditor,
  onPhotoUploaded,
  onResetToOriginal,
}) => {
  const { t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isAdjusted = Boolean(
    photoTransform &&
      (photoTransform.zoom !== 1 ||
        photoTransform.panX !== 0 ||
        photoTransform.panY !== 0 ||
        photoTransform.rotation !== 0 ||
        photoTransform.flipH)
  );

  const handleFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert(t.photoCard.invalidImageAlert);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onPhotoUploaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-4">
      {/* Card Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-3">
        <h2 className="text-base font-semibold text-slate-700 dark:text-slate-200 flex items-center">
          <UserCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mr-2" />
          {t.photoCard.title}
        </h2>
        {isAdjusted && (
          <span className="inline-flex items-center space-x-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 rounded-full">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{t.photoCard.adjustedBadge}</span>
          </span>
        )}
      </div>

      {/* Photo Box */}
      <div className="flex flex-col items-center">
        <div
          onClick={() => {
            if (disabled) return;
            if (photoUrl || rawPhotoUrl) {
              onOpenEditor();
            } else {
              fileInputRef.current?.click();
            }
          }}
          aria-disabled={disabled}
          className={`w-40 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-hidden border-2 border-emerald-600/30 dark:border-emerald-500/40 shadow-inner flex items-center justify-center relative group transition-all ${
            disabled
              ? 'cursor-not-allowed'
              : 'cursor-pointer hover:border-emerald-600 dark:hover:border-emerald-500 hover:shadow-md'
          }`}
          style={{ aspectRatio: '191 / 241' }}
          title={
            disabled
              ? t.photoCard.titleDisabled
              : photoUrl
                ? t.photoCard.titleHasPhoto
                : t.photoCard.titleNoPhoto
          }
        >
          {photoUrl ? (
            <>
              <img
                src={photoUrl}
                alt={t.photoCard.photoAlt}
                className={`w-full h-full object-cover object-bottom transition duration-200 ${
                  disabled ? '' : 'group-hover:scale-[1.02]'
                }`}
              />
              {/* Hover overlay hint */}
              {!disabled && (
                <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-sm font-semibold p-2 text-center">
                  <Crop className="w-5 h-5 mb-1 text-emerald-400" />
                  <span>{t.photoCard.hoverCropHint}</span>
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center text-slate-400 dark:text-slate-500 text-sm p-3 text-center">
              <ImageIcon className="w-8 h-8 mb-1.5 opacity-60" />
              <span className="font-medium text-slate-600 dark:text-slate-300">{t.photoCard.noPhoto}</span>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 font-semibold underline">
                {t.photoCard.clickToUpload}
              </span>
            </div>
          )}
        </div>

        {/* Quick Action Buttons */}
        <div className="w-full space-y-2 mt-3.5">
          <button
            type="button"
            onClick={onOpenEditor}
            disabled={disabled || (!photoUrl && !rawPhotoUrl)}
            className="w-full py-2.5 px-3 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/60 disabled:opacity-50 disabled:pointer-events-none text-emerald-800 dark:text-emerald-300 text-sm font-bold rounded-lg border border-emerald-200 dark:border-emerald-800 transition flex items-center justify-center space-x-1.5 shadow-sm"
          >
            <Crop className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{t.photoCard.cropRepositionBtn}</span>
          </button>

          <div className="flex items-center space-x-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp"
              onChange={handleFilePicked}
              disabled={disabled}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled}
              className="flex-1 py-2 px-3 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:pointer-events-none text-slate-700 dark:text-slate-200 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 transition flex items-center justify-center space-x-1.5"
            >
              <Upload className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              <span>{photoUrl ? t.photoCard.uploadNewBtn : t.photoCard.uploadPhotoBtn}</span>
            </button>

            {isAdjusted && onResetToOriginal && (
              <button
                type="button"
                onClick={onResetToOriginal}
                disabled={disabled}
                className="py-2 px-3 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 disabled:opacity-50 disabled:pointer-events-none text-sm font-semibold rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                title={t.photoCard.resetTitle}
              >
                {t.common.reset}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
