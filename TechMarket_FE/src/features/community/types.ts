export interface CreateThreadPayload {
  channelId: string;
  prefix: string;
  title: string;
  content: string;
  imageUrl: string | null;
}
