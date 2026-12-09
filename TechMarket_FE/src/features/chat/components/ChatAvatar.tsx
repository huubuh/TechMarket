export default function ChatAvatar({
  name,
  image,
  small = false,
}: {
  name?: string;
  image?: string;
  small?: boolean;
}) {
  return (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-cyan-50 font-semibold text-cyan-700 ${small ? 'h-9 w-9 text-xs' : 'h-11 w-11 text-sm'}`}
    >
      {image ? (
        <img src={image} alt="" className="h-full w-full object-cover" />
      ) : (
        name?.charAt(0).toUpperCase() || 'U'
      )}
    </span>
  );
}
