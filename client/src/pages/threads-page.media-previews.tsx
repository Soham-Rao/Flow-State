import { EditorDialog } from "@/components/ui/material-dialog";
import { Button } from "@/components/ui/button";

type MediaPreview = { url: string; name: string } | null;

type ThreadMediaPreviewsProps = {
  videoPreview: MediaPreview;
  imagePreview: MediaPreview;
  onCloseVideo: () => void;
  onCloseImage: () => void;
};

export function ThreadMediaPreviews({
  videoPreview,
  imagePreview,
  onCloseVideo,
  onCloseImage
}: ThreadMediaPreviewsProps): JSX.Element | null {
  const preview = videoPreview ?? imagePreview;
  if (!preview) return null;
  const close = videoPreview ? onCloseVideo : onCloseImage;
  return <EditorDialog open title={videoPreview ? "Video preview" : "Image preview"} description={preview.name}
    overlayClassName="z-[90]" onOpenChange={next=>{ if (!next) close(); }}
    footer={<Button material variant="ghost" onClick={close}>Close</Button>}>
    {videoPreview ? <video controls src={preview.url} className="mt-4 max-h-[60dvh] w-full rounded-xl" /> :
      <img src={preview.url} alt={preview.name} className="mt-4 max-h-[60dvh] w-full rounded-xl object-contain" />}
  </EditorDialog>;
}
