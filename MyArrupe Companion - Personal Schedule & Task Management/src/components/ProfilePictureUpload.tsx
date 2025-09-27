import React, { useState, useRef } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from './ui/dialog';
import { Alert, AlertDescription } from './ui/alert';
import { Camera, Upload, X, Check, AlertTriangle } from 'lucide-react';
import { projectId } from '../utils/supabase/info';
import { supabase } from '../utils/supabase/client';

interface ProfilePictureUploadProps {
  userId: string;
  currentPicture?: string;
  userName: string;
  onPictureUpdate: (newPictureUrl: string) => void;
}

export function ProfilePictureUpload({ 
  userId, 
  currentPicture, 
  userName, 
  onPictureUpdate 
}: ProfilePictureUploadProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be less than 5MB');
      return;
    }

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreview(e.target?.result as string);
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    if (!preview) return;

    setUploading(true);
    setError(null);

    try {
      const session = await supabase.auth.getSession();
      if (!session.data.session?.access_token) {
        setError('Authentication required');
        return;
      }

      // Convert preview to base64 for upload
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-331c41a0/profile-picture/${userId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.data.session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          imageData: preview,
          fileName: `profile-${userId}-${Date.now()}.jpg`
        })
      });

      if (response.ok) {
        const data = await response.json();
        onPictureUpdate(data.profilePictureUrl);
        setSuccess(true);
        setTimeout(() => {
          setIsOpen(false);
          setPreview(null);
          setSuccess(false);
        }, 2000);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to upload image');
      }
    } catch (error) {
      console.error('Upload error:', error);
      setError('Failed to upload image. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const fakeEvent = {
        target: { files: [file] }
      } as React.ChangeEvent<HTMLInputElement>;
      handleFileSelect(fakeEvent);
    }
  };

  const resetState = () => {
    setPreview(null);
    setError(null);
    setSuccess(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      setIsOpen(open);
      if (!open) resetState();
    }}>
      <DialogTrigger asChild>
        <Card className="cursor-pointer hover:shadow-lg transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Avatar className="w-16 h-16">
                  <AvatarImage src={currentPicture} alt={userName} />
                  <AvatarFallback className="bg-gradient-to-r from-primary to-accent text-white text-xl">
                    {userName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="absolute -bottom-1 -right-1 bg-primary rounded-full p-1.5">
                  <Camera className="w-3 h-3 text-white" />
                </div>
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">Profile Picture</h3>
                <p className="text-sm text-muted-foreground">
                  {currentPicture ? 'Update your profile picture' : 'Upload your profile picture'}
                </p>
              </div>
              <Button variant="outline" size="sm">
                <Upload className="w-4 h-4 mr-2" />
                {currentPicture ? 'Change' : 'Upload'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="w-5 h-5" />
            Update Profile Picture
          </DialogTitle>
          <DialogDescription>
            Upload a new profile picture. Supports JPG, PNG, and GIF files up to 5MB.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="w-4 h-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert className="border-green-200 bg-green-50">
              <Check className="w-4 h-4 text-green-600" />
              <AlertDescription className="text-green-800">
                Profile picture updated successfully!
              </AlertDescription>
            </Alert>
          )}

          {/* Current Picture */}
          <div className="flex justify-center">
            <Avatar className="w-24 h-24">
              <AvatarImage src={preview || currentPicture} alt={userName} />
              <AvatarFallback className="bg-gradient-to-r from-primary to-accent text-white text-2xl">
                {userName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </div>

          {/* Upload Area */}
          <div
            className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary transition-colors"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
            
            <div className="space-y-2">
              <Upload className="w-8 h-8 mx-auto text-muted-foreground" />
              <div>
                <Button
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                >
                  Choose Image
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                or drag and drop an image here
              </p>
              <p className="text-xs text-muted-foreground">
                Supports JPG, PNG, GIF (max 5MB)
              </p>
            </div>
          </div>

          {preview && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Preview:</h4>
              <div className="flex justify-center p-4 bg-gray-50 rounded-lg">
                <img
                  src={preview}
                  alt="Preview"
                  className="w-24 h-24 object-cover rounded-full border-2 border-primary"
                />
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => setIsOpen(false)}
            disabled={uploading}
          >
            Cancel
          </Button>
          {preview && (
            <Button
              variant="outline"
              onClick={resetState}
              disabled={uploading}
            >
              <X className="w-4 h-4 mr-2" />
              Clear
            </Button>
          )}
          <Button
            onClick={handleUpload}
            disabled={!preview || uploading}
            className="bg-gradient-to-r from-primary to-accent"
          >
            {uploading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Upload Picture
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}