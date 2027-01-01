import type { AppCaseContext } from '../../shared/contracts/app-contracts';
import { attachmentImage } from './attachments';
import { readCommunicationData } from './data';

/** Pictures that this level's messages show. */
export const messagesMedia = (caseData: AppCaseContext) => readCommunicationData(caseData).threads
  .flatMap(thread => thread.messages.map(message => attachmentImage(message.attachment?.asset)));
