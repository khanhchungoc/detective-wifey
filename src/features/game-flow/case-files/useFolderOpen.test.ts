import { describe, expect, it } from 'vitest';
import { FOLDER_TAB_H } from './FolderParts';
import { resolveFolderOpenPose } from './useFolderOpen';

describe('resolveFolderOpenPose', () => {
  const from = { left: 27, top: 84, width: 336, height: 676 };
  const stage = { left: 16, top: 68, width: 358, height: 752 };
  const boardTop = 48;
  const { board, cover } = resolveFolderOpenPose(from, stage, boardTop);

  it('puts the open board exactly on the body of the tapped folder', () => {
    expect(stage.left + board.x).toBeCloseTo(from.left);
    expect(stage.width * board.scaleX).toBeCloseTo(from.width);
    expect(stage.top + board.y + boardTop * board.scaleY).toBeCloseTo(from.top + FOLDER_TAB_H);
    expect(stage.top + board.y + stage.height * board.scaleY).toBeCloseTo(from.top + from.height);
  });

  it('keeps the cover at the size and position of the tapped folder', () => {
    expect(board.scaleX * cover.scaleX).toBeCloseTo(1);
    expect(board.scaleY * cover.scaleY).toBeCloseTo(1);
    expect(stage.top + board.y + cover.top * board.scaleY).toBeCloseTo(from.top);
  });
});
