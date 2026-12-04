import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Trash2, Edit3 } from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { CustomService, CustomServiceItem } from '../types';

const QUICK_UNIT_NAMES = ['Decoration', 'Lighting', 'Flower Decoration', 'Sound System'];

interface ServiceUnitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (service: CustomService) => void;
  initialService?: CustomService | null;
}

/**
 * Shared modal for adding or editing a Service Unit (e.g. Decoration, Lighting)
 * containing multiple items with flexible quantities and one combined unit price.
 */
export function ServiceUnitModal({ isOpen, onClose, onSave, initialService }: ServiceUnitModalProps) {
  const [unitName, setUnitName] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [items, setItems] = useState<CustomServiceItem[]>([{ name: '', qty: '' }]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialService) {
      setUnitName(initialService.name || '');
      setUnitPrice(initialService.price !== undefined ? String(initialService.price) : '');
      setItems(
        initialService.items && initialService.items.length > 0
          ? initialService.items.map(i => ({ name: i.name, qty: i.qty || '' }))
          : [{ name: '', qty: '' }]
      );
    } else {
      setUnitName('');
      setUnitPrice('');
      setItems([{ name: '', qty: '' }]);
    }
  }, [isOpen, initialService]);

  const handleItemChange = (index: number, field: keyof CustomServiceItem, value: string) => {
    setItems(prev => prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item)));
  };

  const handleAddRow = () => {
    setItems(prev => [...prev, { name: '', qty: '' }]);
  };

  const handleRemoveRow = (index: number) => {
    setItems(prev => {
      if (prev.length <= 1) return [{ name: '', qty: '' }];
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const handleSave = () => {
    if (!unitName.trim()) {
      toast.error('Service / Unit name is required');
      return;
    }

    const cleanedItems = items
      .map(item => ({ name: item.name.trim(), qty: item.qty.trim() }))
      .filter(item => item.name.length > 0);

    onSave({
      id: initialService?.id || `SRV-${Date.now()}`,
      name: unitName.trim(),
      price: Number(unitPrice) || 0,
      items: cleanedItems.length > 0 ? cleanedItems : undefined,
    });
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[540px] max-h-[90vh] flex flex-col bg-card border-border">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl">
            {initialService ? 'Edit Service Unit' : 'Add Service Unit'}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-5 py-2 pr-1 custom-scrollbar">
          {/* Unit / Service Name */}
          <div className="space-y-2">
            <Label className="text-sm font-semibold">Service / Unit Name *</Label>
            <Input
              placeholder="e.g. Decoration, Lighting"
              value={unitName}
              onChange={(e) => setUnitName(e.target.value)}
              className="bg-background"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {QUICK_UNIT_NAMES.map(preset => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setUnitName(preset)}
                  className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                    unitName === preset
                      ? 'bg-purple-600 text-white border-purple-600'
                      : 'bg-muted/50 text-muted-foreground border-border hover:bg-purple-500/10 hover:text-purple-600 hover:border-purple-500/30'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Sub-items inside this unit */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold">Items Included in this Unit</Label>
              <span className="text-[11px] text-muted-foreground">Optional — billed together as one unit</span>
            </div>

            <div className="space-y-2">
              {items.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    placeholder="Item (e.g. Backdrop, Gate, Gopuram)"
                    value={item.name}
                    onChange={(e) => handleItemChange(idx, 'name', e.target.value)}
                    className="flex-1 bg-background h-9 text-sm"
                  />
                  <Input
                    placeholder="Qty (e.g. 1, 2 sets, 100 ft)"
                    value={item.qty}
                    onChange={(e) => handleItemChange(idx, 'qty', e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && idx === items.length - 1 && item.name.trim()) {
                        e.preventDefault();
                        handleAddRow();
                      }
                    }}
                    className="w-36 sm:w-40 bg-background h-9 text-sm"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveRow(idx)}
                    className="h-9 w-9 text-destructive hover:text-destructive hover:bg-destructive/10 shrink-0"
                    title="Remove row"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddRow}
              className="w-full border-dashed border-purple-500/40 text-purple-600 dark:text-purple-400 hover:bg-purple-500/10 h-9"
            >
              <Plus className="w-4 h-4 mr-1.5" /> Add Another Item
            </Button>
          </div>

          {/* Combined Unit Price */}
          <div className="space-y-2 pt-2 border-t border-border">
            <Label className="text-sm font-semibold">Total Price for this Unit (₹)</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold">₹</span>
              <Input
                type="number"
                min="0"
                placeholder="0"
                value={unitPrice}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setUnitPrice(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSave();
                  }
                }}
                className="pl-7 bg-background h-11 text-base font-semibold"
              />
            </div>
          </div>
        </div>

        <DialogFooter className="pt-2 border-t border-border">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" className="bg-purple-600 hover:bg-purple-700 text-white font-semibold" onClick={handleSave}>
            {initialService ? 'Save Changes' : 'Add Service Unit'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface ServiceUnitsTableProps {
  services: CustomService[];
  onEdit: (service: CustomService) => void;
  onRemove: (serviceId: string) => void;
  compact?: boolean;
  animationRef?: React.Ref<HTMLTableSectionElement>;
}

/**
 * Shared table displaying Service Units, their included sub-items/quantities, and unit totals.
 */
export function ServiceUnitsTable({ services, onEdit, onRemove, compact, animationRef }: ServiceUnitsTableProps) {
  if (services.length === 0) return null;

  return (
    <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead className="font-bold">Service / Unit</TableHead>
            <TableHead className="text-right font-bold w-28 sm:w-32">Amount (₹)</TableHead>
            <TableHead className="w-20 text-center font-bold">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody ref={animationRef}>
          {services.map((service) => (
            <TableRow key={service.id}>
              <TableCell className={compact ? 'py-2' : 'py-3'}>
                <p className="font-semibold text-foreground">{service.name}</p>
                {service.items && service.items.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {service.items.map((item, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 text-xs bg-muted/60 text-foreground/90 border border-border/60 rounded-md px-2 py-0.5"
                      >
                        <span>{item.name}</span>
                        {item.qty && (
                          <span className="text-muted-foreground font-semibold">({item.qty})</span>
                        )}
                      </span>
                    ))}
                  </div>
                )}
              </TableCell>
              <TableCell className="text-right font-bold text-foreground whitespace-nowrap">
                ₹{(service.price || 0).toLocaleString('en-IN')}
              </TableCell>
              <TableCell className="text-center">
                <div className="flex items-center justify-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => onEdit(service)}
                    className={`${compact ? 'w-7 h-7' : 'w-8 h-8'} text-muted-foreground hover:text-primary hover:bg-primary/10`}
                    title="Edit Service Unit"
                  >
                    <Edit3 className="w-4 h-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => onRemove(service.id)}
                    className={`${compact ? 'w-7 h-7' : 'w-8 h-8'} text-destructive hover:text-destructive hover:bg-destructive/10`}
                    title="Remove Service Unit"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
