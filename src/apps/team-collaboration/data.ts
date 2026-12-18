import { record, records, textFields } from '../../shared/data/read';

export interface TeamChannelMessage {
  id: string;
  sender: string;
  time: string;
  text: string;
  clueRefId: string;
}

export interface TeamChannel {
  id: string;
  name: string;
  lastMessage: string;
  suspectName: string;
  clueRefId: string;
  messages: TeamChannelMessage[];
}

export function readAppData(value: unknown): { channels: TeamChannel[] } {
  const data = record(value);
  return {
    channels: records(data.channels).map((row) => ({
      ...textFields(row, ['id', 'name', 'lastMessage', 'suspectName', 'clueRefId'] as const),
      messages: records(row.messages).map((msg) =>
        textFields(msg, ['id', 'sender', 'time', 'text', 'clueRefId'] as const),
      ),
    })),
  };
}
