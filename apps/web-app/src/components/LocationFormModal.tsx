import React, { useState } from 'react';
import {
  LOCATION_COLORS,
  LocationNode,
  canMoveLocation,
  formatLocationPath,
  getDescendantLocationIds,
} from '@memory-box/core';
import { useApp } from '../store';
import { LocationPickerModal, ModalSheet } from './UiParts';
import { ICON_CHOICES } from './LocIcon';

export const LocationFormModal: React.FC<{
  editing?: LocationNode;
  defaultParentId: string | null;
  onClose: () => void;
  onSaved?: (locId: string) => void;
}> = ({ editing, defaultParentId, onClose, onSaved }) => {
  const { data, addLocation, updateLocation, toast } = useApp();
  const [name, setName] = useState(editing?.name ?? '');
  const [icon, setIcon] = useState(editing?.icon ?? (defaultParentId ? '📦' : '🏠'));
  const [color, setColor] = useState(
    editing?.color ??
      (defaultParentId
        ? data.locations.find((l) => l.id === defaultParentId)?.color ?? LOCATION_COLORS[0]
        : LOCATION_COLORS[data.locations.filter((l) => !l.parentId).length % LOCATION_COLORS.length])
  );
  const [parentId, setParentId] = useState<string | null>(editing ? editing.parentId : defaultParentId);
  const [code, setCode] = useState(editing?.code ?? '');
  const [note, setNote] = useState(editing?.note ?? '');
  const [pickingParent, setPickingParent] = useState(false);

  const disabledIds = editing
    ? new Set(getDescendantLocationIds(data.locations, editing.id, true))
    : undefined;

  const handleSave = () => {
    if (!name.trim()) {
      toast('请填写位置名称', 'error');
      return;
    }
    if (editing) {
      if (!canMoveLocation(data.locations, editing.id, parentId)) {
        toast('不能移动到自己的子位置里', 'error');
        return;
      }
      const ok = updateLocation(editing.id, {
        name,
        icon,
        color,
        code: code.trim() || undefined,
        note: note.trim() || undefined,
        parentId,
      });
      if (ok) {
        toast('已更新位置信息', 'success');
        onSaved?.(editing.id);
        onClose();
      }
    } else {
      const created = addLocation({ parentId, name, icon, color, code, note });
      toast(`已创建位置「${created.name}」`, 'success');
      onSaved?.(created.id);
      onClose();
    }
  };

  return (
    <>
      <ModalSheet
        title={editing ? '编辑位置' : parentId ? '新建子位置' : '新建位置'}
        onClose={onClose}
        footer={
          <>
            <button type="button" className="btn btn-soft btn-block" onClick={onClose}>
              取消
            </button>
            <button type="button" className="btn btn-primary btn-block" onClick={handleSave}>
              保存
            </button>
          </>
        }
      >
        <div className="field">
          <label>上级位置</label>
          <button
            type="button"
            className="input picker-trigger"
            onClick={() => setPickingParent(true)}
          >
            <span className="truncate">
              {parentId ? formatLocationPath(data.locations, parentId) : '顶层大位置（如：客厅、厨房、书房）'}
            </span>
            <span className="picker-action">更改</span>
          </button>
        </div>

        <div className="form-row">
          <div className="field">
            <label>名称 *</label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={parentId ? '左抽屉 / 第2层' : '客厅 / 厨房 / 书房'}
              autoFocus
            />
          </div>
          <div className="field">
            <label>编号（选填）</label>
            <input
              className="input"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="KT-01-A"
            />
          </div>
        </div>

        <div className="field">
          <label>图标</label>
          <div className="emoji-grid">
            {ICON_CHOICES.map(({ key, label, Icon }) => (
              <button
                key={key}
                type="button"
                title={label}
                aria-label={label}
                className={`emoji-btn ${icon === key ? 'active' : ''}`}
                onClick={() => setIcon(key)}
              >
                <Icon size={18} strokeWidth={1.8} />
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label>色标</label>
          <div className="swatch-row">
            {LOCATION_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`swatch ${color === c ? 'active' : ''}`}
                style={{ background: c }}
                onClick={() => setColor(c)}
                aria-label={c}
              />
            ))}
          </div>
        </div>

        <div className="field">
          <label>备注</label>
          <input
            className="input"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="例如：透明无印收纳盒，放数码线材"
          />
        </div>
      </ModalSheet>

      {pickingParent && (
        <LocationPickerModal
          title="选择上级位置"
          locations={data.locations}
          value={parentId}
          allowRoot
          disabledIds={disabledIds}
          onSelect={setParentId}
          onClose={() => setPickingParent(false)}
        />
      )}
    </>
  );
};
