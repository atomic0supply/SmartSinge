import React, { useState, useRef } from 'react';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '../../firebase';
import { UploadCloud, Image as ImageIcon } from 'lucide-react';

interface Props {
  currentUrl?: string;
  onUploadSuccess: (url: string) => void;
  folder?: string;
}

export default function FirebaseUploader({ currentUrl, onUploadSuccess, folder = 'media' }: Props) {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleUpload(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleUpload(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleUpload = (file: File) => {
    if (!storage) {
        console.error("Storage not initialized");
        alert("Configuración de almacenamiento no completada.");
        return;
    }
    const storageRef = ref(storage, `${folder}/${Date.now()}_${file.name}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    setIsUploading(true);
    setProgress(0);

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const p = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        setProgress(p);
      },
      (error) => {
        console.error("Error uploading file:", error);
        alert("Error al subir archivo. Verifica permisos.");
        setIsUploading(false);
      },
      () => {
        getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
          onUploadSuccess(downloadURL);
          setIsUploading(false);
          setProgress(0);
        });
      }
    );
  };

  return (
    <div 
      className={`border-2 border-dashed ${isUploading ? 'border-primary bg-primary/5' : 'border-gray-300 hover:border-gray-400'} rounded-lg p-4 text-center transition-colors cursor-pointer relative overflow-hidden flex flex-col items-center justify-center`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onClick={() => fileInputRef.current?.click()}
    >
      <input 
        type="file" 
        className="hidden" 
        ref={fileInputRef} 
        onChange={handleFileChange}
        accept="image/*,video/mp4,video/webm"
      />
      
      {isUploading ? (
        <div className="w-full space-y-2">
            <div className="text-sm font-medium text-primary">Subiendo... {Math.round(progress)}%</div>
            <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full bg-primary transition-all duration-300" style={{ width: `${progress}%` }} />
            </div>
        </div>
      ) : (
        <div className="space-y-2 flex flex-col items-center pointer-events-none">
            <UploadCloud className="w-8 h-8 text-gray-400" />
            <p className="text-sm font-medium text-gray-600">Haz clic o arrastra un archivo</p>
            <p className="text-xs text-gray-500 max-w-xs leading-tight">Soporta imágenes para promociones y logos, videos MP4/WebM para Attract Loop.</p>
        </div>
      )}
    </div>
  );
}
