import React from 'react';
import { createPortal } from 'react-dom';
import { Bill } from '../types';
import { useStore } from '../store/useStore';
import { format } from 'date-fns';
import { getBillDisplayInfo } from '../hooks/useBillCalculations';

export const PrintReceipt = ({ bill }: { bill: Bill }) => {
  const { preferences, inventory } = useStore();
  const biz = preferences.businessDetails || {
    name: 'Padma POS',
    tagline: '',
    address: '',
    phone: '',
    terms: '',
    signatureLabel: 'Authorized Signatory'
  };

  const isThermal = preferences.receiptTemplate.includes('Thermal');
  const thermalSize = preferences.receiptTemplate.includes('112') ? '112mm' : preferences.receiptTemplate.includes('58') ? '58mm' : '80mm';
  const paid = bill.payments?.reduce((acc, p) => acc + p.amount, 0) || 0;
  const balance = Math.max(0, bill.totalCost - paid - (bill.discount || 0));
  const servicesTotal = bill.customServices?.reduce((acc, s) => acc + s.price, 0) || 0;
  const itemsSubtotal = bill.totalCost - (bill.transportationCharges || 0) - (bill.coolieCharges || 0) + (bill.discount || 0) - (bill.damageCharges || 0) - servicesTotal;

  let totalOverrideDifference = 0;
  const enrichedItems = bill.items.map(item => {
    const originalItem = inventory.find(i => i.id === item.inventoryId);
    const actualPrice = originalItem ? originalItem.price : item.price;
    // Only show "discounted" prices if we actually gave them a cheaper rate.
    // If we charged them more than usual, hide the original price so it doesn't look like we looted them.
    const isCustom = actualPrice > item.price;
    const itemDays = item.days || 1;
    if (isCustom) {
      totalOverrideDifference += (actualPrice - item.price) * item.qtyIssued * itemDays;
    }
    return { ...item, actualPrice, isCustom, itemDays };
  });

  const renderClickablePhones = (phoneStr?: string) => {
    if (!phoneStr) return null;
    return phoneStr.split(',').map((num, i, arr) => {
      const cleanNum = num.trim();
      return (
        <span key={i}>
          <a href={`tel:${cleanNum.replace(/[^0-9+]/g, '')}`} className="text-inherit hover:underline cursor-pointer">{cleanNum}</a>
          {i < arr.length - 1 && ', '}
        </span>
      );
    });
  };

  if (isThermal) {
    return createPortal(
      <div id="print-section" className="hidden print:block font-mono text-black mx-auto text-[12px] leading-tight p-2" style={{ width: thermalSize, maxWidth: thermalSize }}>
        <div className="text-center mb-4 flex flex-col items-center">
          <img src="/logo.png" alt="Padma Suppliers Logo" className="w-12 h-12 mb-2 object-contain filter grayscale" />
          <h1 className="text-lg font-bold uppercase">{biz.name}</h1>
          {biz.tagline && <p className="text-xs">{biz.tagline}</p>}
          {biz.address && <p className="text-xs mt-1">{biz.address}</p>}
          {biz.phone && <p className="text-xs">Ph: {renderClickablePhones(biz.phone)}</p>}
          {biz.landline && <p className="text-xs">Landline: {renderClickablePhones(biz.landline)}</p>}
        </div>

        <div className="border-b border-dashed border-black pb-2 mb-2">
          <p><strong>{bill.isQuotation ? 'Quotation ID:' : 'Order ID:'}</strong> {bill.id}</p>
          <p><strong>Date:</strong> {format(new Date(), 'dd MMM yyyy HH:mm')}</p>
          <p><strong>Customer:</strong> {bill.customerName}</p>
          {bill.mobile && <p><strong>Phone:</strong> {renderClickablePhones(bill.mobile)}</p>}
          <p><strong>Event Date:</strong> {bill.eventDate ? bill.eventDate.split('-').reverse().join('-') : 'N/A'}</p>
        </div>

        {enrichedItems.length > 0 && (
          <table className="w-full text-left mb-2">
          <thead>
            <tr className="border-b border-dashed border-black">
              <th className="py-1">Item</th>
              <th className="py-1 text-center">Qty</th>
              <th className="py-1 text-right">Price</th>
            </tr>
          </thead>
          <tbody>
            {enrichedItems.map((item, idx) => (
              <tr key={idx}>
                <td className="py-1">
                  {item.name}
                  {item.isCustom && <span className="block text-[10px] text-gray-500 line-through">₹{item.actualPrice}</span>}
                </td>
                <td className="py-1 text-center">{item.qtyIssued}</td>
                <td className="py-1 text-right">
                  {item.isCustom && <span className="block text-[10px] text-gray-500 line-through">₹{item.actualPrice * item.qtyIssued * item.itemDays}</span>}
                  ₹{item.price * item.qtyIssued * item.itemDays}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        )}

        {bill.damageDetails && bill.damageDetails.length > 0 && (
          <div className="mt-2 mb-2 border-t border-dashed border-black pt-2">
            <p className="font-bold pb-1 text-center">Damaged / Missing Items</p>
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-dashed border-black">
                  <th className="py-1">Item</th>
                  <th className="py-1 text-center">Qty</th>
                  <th className="py-1 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {bill.damageDetails.map((dmg, idx) => (
                  <tr key={idx}>
                    <td className="py-1">{dmg.name}</td>
                    <td className="py-1 text-center">{dmg.qty}</td>
                    <td className="py-1 text-right">₹{dmg.totalCharge}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {bill.customServices && bill.customServices.length > 0 && (
          <div className="mb-4 border-t border-dashed border-black pt-2">
            <h4 className="font-bold border-b border-dashed border-black mb-1 uppercase text-center text-xs pb-1">Services & Decorations</h4>
            <table className="w-full text-left text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-dashed border-black">
                  <th className="py-1 pr-1">Service / Item</th>
                  <th className="py-1 px-1 text-center">Qty</th>
                  <th className="py-1 pl-1 text-right">Amt</th>
                </tr>
              </thead>
              {bill.customServices.map((service, idx) => {
                const serviceItems = service.items && service.items.length > 0 ? service.items : [];
                return (
                  <tbody key={service.id || idx}>
                    <tr className={serviceItems.length === 0 ? 'border-b border-dashed border-black' : ''}>
                      <td className="pt-1.5 pb-0.5 pr-1 font-bold">{service.name}</td>
                      <td className="pt-1.5 pb-0.5 px-1 text-center"></td>
                      <td className="pt-1.5 pb-0.5 pl-1 text-right font-bold whitespace-nowrap">
                        ₹{service.price.toLocaleString('en-IN')}
                      </td>
                    </tr>
                    {serviceItems.map((subItem, subIdx) => (
                      <tr
                        key={subIdx}
                        className={subIdx === serviceItems.length - 1 ? 'border-b border-dashed border-black' : ''}
                      >
                        <td className="py-0.5 pr-1 pl-2">- {subItem.name}</td>
                        <td className="py-0.5 px-1 text-center whitespace-nowrap">{subItem.qty || '—'}</td>
                        <td className="py-0.5 pl-1"></td>
                      </tr>
                    ))}
                  </tbody>
                );
              })}
            </table>
          </div>
        )}

        <div className="border-t border-dashed border-black pt-2 mb-4 space-y-1 text-right">
          <p>Base Amount: <strong>₹{itemsSubtotal}</strong></p>
          {servicesTotal > 0 ? <p>Services Total: <strong>+₹{servicesTotal}</strong></p> : null}
          {totalOverrideDifference > 0 ? <p className="text-gray-600">Rate Savings: <strong>₹{totalOverrideDifference}</strong></p> : null}
          {bill.transportationCharges ? <p>Transportation: <strong>+₹{bill.transportationCharges}</strong></p> : null}
          {bill.coolieCharges ? <p>Labor Charges: <strong>+₹{bill.coolieCharges}</strong></p> : null}
          {bill.damageCharges ? <p>Damage Charges: <strong>+₹{bill.damageCharges}</strong></p> : null}
          {bill.discount ? <p>Discount: <strong>-₹{bill.discount}</strong></p> : null}
          <p className="border-t border-dashed border-black pt-1 mt-1">Total Cost: <strong>₹{bill.totalCost}</strong></p>
          {!bill.isQuotation && (
            <>
              <p>Paid: <strong>₹{paid}</strong></p>
              <p className="text-sm border-t border-dashed border-black pt-1 mt-1">Balance Due: <strong>₹{balance}</strong></p>
            </>
          )}
        </div>

        {bill.isQuotation && (
          <div className="mb-4 text-[10px] text-justify whitespace-pre-wrap border p-1 uppercase font-bold text-center">
            This is a quotation only. Stock is not guaranteed until converted to an order.
          </div>
        )}

        {biz.terms && (
          <div className="mb-6 text-[10px] text-justify whitespace-pre-wrap">
            <strong>Terms:</strong><br/>
            {biz.terms}
          </div>
        )}

        <div className="text-center mt-8 pt-4 border-t border-dashed border-black">
          {!bill.isQuotation && <p>All items must be returned in their original condition.</p>}
          <p>Thank you for your business!</p>
        </div>
      </div>,
      document.body
    );
  }

  const displayStatus = getBillDisplayInfo(bill).status;
  const isEstStatus = displayStatus === 'Upcoming' || displayStatus === 'Active' || displayStatus === 'Partially Active';
  const isReturnedStatus = displayStatus === 'Pending' || displayStatus === 'Settled';

  const getReturnDate = (item: any) => {
    const itemReturns = bill.returnHistory?.filter(r => r.items.some(i => i.name === item.name));
    if (itemReturns && itemReturns.length > 0) {
      const lastReturn = itemReturns[itemReturns.length - 1];
      try { return format(new Date(lastReturn.date), 'dd-MM-yyyy'); } catch(e){}
    }
    return '';
  };

  // A4 Layout - Exactly matching screenshots
  return createPortal(
    <div id="print-section" className="hidden print:block font-sans text-black bg-white w-full max-w-[210mm] mx-auto p-4 sm:p-8 print:p-0">
      <style>
        {`
          @media print {
            @page { margin: 0mm; }
          }
        `}
      </style>
      <table className="w-full">
        <thead>
          <tr>
            <td className="print:pt-8 print:px-8">
              {/* Header */}
              <div className="flex justify-between items-start border-b-2 border-black pb-2 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 shrink-0 mt-1">
                    <img src="/logo.png" alt="Padma Suppliers Logo" className="w-full h-full object-contain" />
                  </div>
                  <div>
                    <h1 className="text-xl font-serif font-bold uppercase tracking-tight leading-none mt-1">
                      {biz.name === 'Padma Suppliers, Events & Decorations' ? 'PADMA SUPPLIERS EVENTS & DECORATIONS' : (biz.name || 'PADMA SUPPLIERS')}
                    </h1>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-sm">{bill.isQuotation ? 'QUOTATION' : `Invoice #: ${bill.id}`}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{biz.tagline || 'Premium Tenthouse & Event Rentals'}</p>
                </div>
              </div>
            </td>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="print:px-8">

              {/* Customer Info */}
              <div className="bg-gray-50 rounded-lg p-4 mb-6 space-y-1 text-sm border border-gray-100">
                <p><span className="font-bold text-gray-700">Customer Name:</span> {bill.customerName}</p>
                <p><span className="font-bold text-gray-700">Mobile:</span> {renderClickablePhones(bill.mobile)}</p>
                {bill.address && <p><span className="font-bold text-gray-700">Address:</span> {bill.address}</p>}
              </div>

      {/* Items Table */}
      {enrichedItems.length > 0 && (
      <table className="w-full text-left mb-6 border-collapse text-sm">
        <thead>
          <tr className="border-b-2 border-black">
            <th className="py-2 px-1 font-bold">{bill.isQuotation ? 'Equipment Requested' : 'Equipment Taken'}</th>
            <th className="py-2 px-1 font-bold text-center">Qty</th>
            <th className="py-2 px-1 font-bold text-center">Time</th>
            <th className="py-2 px-1 font-bold text-center">Rate</th>
            <th className="py-2 px-1 font-bold text-right">Amount</th>
          </tr>
        </thead>
        <tbody className="align-top">
          {enrichedItems.map((item, idx) => {
            const retDate = getReturnDate(item);
            const amount = item.price * item.qtyIssued * item.itemDays;
            const actualAmount = item.actualPrice * item.qtyIssued * item.itemDays;
            return (
              <tr key={idx} className="border-b border-gray-200">
                <td className="py-4 px-1 pr-4">
                  <div className="flex items-center gap-2">
                    <span className="font-bold">{item.name}</span>
                    {isReturnedStatus && <span className="text-[9px] text-gray-500 border border-gray-300 rounded px-1 py-0.5 uppercase tracking-wide">Returned</span>}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    {isReturnedStatus && retDate ? (
                      `Issued: ${format(new Date(item.issueDate), 'dd-MM-yyyy')} | Ret: ${retDate}`
                    ) : (
                      `Issued: ${format(new Date(item.issueDate), 'dd-MM-yyyy')}`
                    )}
                  </div>
                </td>
                <td className="py-4 px-1 text-center">{item.qtyIssued}</td>
                <td className="py-4 px-1 text-center">{item.itemDays} Days</td>
                <td className="py-4 px-1 text-center">
                  {item.isCustom ? (
                    <div className="flex flex-col items-center">
                      <span className="text-xs text-gray-400 line-through">₹{item.actualPrice}/day</span>
                      <span>₹{item.price}/day</span>
                    </div>
                  ) : (
                    <span>₹{item.price}/day</span>
                  )}
                </td>
                <td className={`py-4 px-1 text-right ${isEstStatus ? 'italic text-gray-500' : 'font-medium'}`}>
                  {item.isCustom ? (
                    <div className="flex flex-col items-end">
                      <span className="text-xs text-gray-400 line-through">₹{actualAmount}</span>
                      <span>₹{amount} {isEstStatus ? '(Est.)' : ''}</span>
                    </div>
                  ) : (
                    <span>₹{amount} {isEstStatus ? '(Est.)' : ''}</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      )}

      {/* Services & Decorations Section */}
      {bill.customServices && bill.customServices.length > 0 && (
        <div className="mt-6 mb-4">
          <h4 className="font-bold border-b-2 border-black mb-2 pb-1 text-lg">Services & Decorations</h4>
          <table className="w-full text-left border-collapse text-sm border border-gray-300">
            <thead className="bg-gray-100/80">
              <tr className="border-b-2 border-black">
                <th className="py-2 px-3 font-bold border-r border-gray-300 w-[60%]">Service / Item</th>
                <th className="py-2 px-2 font-bold text-center border-r border-gray-300 w-[20%]">Qty</th>
                <th className="py-2 px-3 font-bold text-right w-[20%]">Amount</th>
              </tr>
            </thead>
            {bill.customServices.map((service, idx) => {
              const serviceItems = service.items && service.items.length > 0 ? service.items : [];
              if (serviceItems.length === 0) {
                return (
                  <tbody key={service.id || idx} className="break-inside-avoid">
                    <tr className="border-b-2 border-gray-400">
                      <td className="py-2.5 px-3 font-bold border-r border-gray-300">{service.name}</td>
                      <td className="py-2.5 px-2 text-center text-gray-500 border-r border-gray-300">—</td>
                      <td className="py-2.5 px-3 text-right font-bold">₹{service.price.toLocaleString('en-IN')}</td>
                    </tr>
                  </tbody>
                );
              }

              return (
                <tbody key={service.id || idx} className="break-inside-avoid">
                  <tr className="border-b border-gray-200 bg-gray-50/60">
                    <td className="py-2 px-3 font-bold border-r border-gray-300">{service.name}</td>
                    <td className="py-2 px-2 text-center border-r border-gray-300"></td>
                    <td
                      rowSpan={serviceItems.length + 1}
                      className="py-2.5 px-3 text-right font-bold align-middle border-b-2 border-gray-400 bg-white whitespace-nowrap"
                    >
                      ₹{service.price.toLocaleString('en-IN')}
                    </td>
                  </tr>
                  {serviceItems.map((subItem, subIdx) => {
                    const isLast = subIdx === serviceItems.length - 1;
                    return (
                      <tr key={subIdx} className={isLast ? 'border-b-2 border-gray-400' : 'border-b border-gray-200'}>
                        <td className="py-1.5 px-3 pl-6 text-gray-800 border-r border-gray-300">
                          • {subItem.name}
                        </td>
                        <td className="py-1.5 px-2 text-center font-medium text-gray-800 border-r border-gray-300">
                          {subItem.qty || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              );
            })}
          </table>
        </div>
      )}

      {/* Totals Section */}
      <div className="flex justify-end">
        <div className="w-72">
          {/* Subtotals */}
          <div className="space-y-2 mb-2 text-sm font-bold">
            <div className="flex justify-between">
              <span>{isEstStatus ? 'Items Total (Est.):' : 'Items Total:'}</span>
              <span>₹{itemsSubtotal}</span>
            </div>
            
            {servicesTotal > 0 && (
              <div className="flex justify-between pt-1">
                <span>Services Total:</span>
                <span>₹{servicesTotal}</span>
              </div>
            )}
            
            {totalOverrideDifference > 0 && (
              <div className="flex justify-between text-gray-500 font-normal">
                <span>Rate Savings:</span>
                <span>₹{totalOverrideDifference}</span>
              </div>
            )}
            
            {!bill.isQuotation && (bill.payments && bill.payments.length > 0 ? (
              <div className="pt-2">
                <span className="block mb-1">Payments Received:</span>
                {bill.payments.map((p, i) => (
                  <div key={i} className="flex justify-between text-gray-600 font-normal ml-2">
                    <span>{format(new Date(p.date), 'dd-MM-yyyy')}:</span>
                    <span>- ₹{p.amount}</span>
                  </div>
                ))}
                <div className="flex justify-between mt-1 pt-1 border-t border-gray-200">
                  <span>Total Paid:</span>
                  <span>- ₹{paid}</span>
                </div>
              </div>
            ) : (
              <div className="flex justify-between">
                <span>Advance Received:</span>
                <span>- ₹{paid}</span>
              </div>
            ))}

            {!!bill.transportationCharges && bill.transportationCharges > 0 && (
              <div className="flex justify-between pt-2">
                <span>Transportation:</span>
                <span>₹{bill.transportationCharges}</span>
              </div>
            )}

            {!!bill.coolieCharges && bill.coolieCharges > 0 && (
              <div className="flex justify-between pt-1">
                <span>Labor Charges:</span>
                <span>₹{bill.coolieCharges}</span>
              </div>
            )}

            {!!bill.discount && bill.discount > 0 && (
              <div className="flex justify-between pt-1">
                <span>Discount / Waived:</span>
                <span>- ₹{bill.discount}</span>
              </div>
            )}

            {!bill.isQuotation && (
              <div className="flex justify-between pt-3 mt-3 border-t-2 border-black text-lg">
                <span>Balance Due:</span>
                <span>₹{balance}</span>
              </div>
            )}
          </div>

          {/* Grand Total */}
          <div className="flex justify-between items-center border-t-2 border-black pt-2 pb-2">
            <span className="font-bold text-lg">Grand Total:</span>
            <span className="font-bold text-xl">₹{bill.totalCost}</span>
          </div>
        </div>
      </div>

          {/* Footer Notes in Body */}
          <div className="mt-8 text-xs text-gray-500 space-y-1">
            {bill.isQuotation && (
              <p className="font-bold text-gray-800 uppercase mb-2 text-sm text-center border p-2 bg-gray-50 rounded">This is a quotation only. Stock is not guaranteed until officially confirmed and converted to an order.</p>
            )}
            {biz.terms && <p className="mb-4"><strong>Terms & Conditions:</strong> {biz.terms}</p>}
            <p className="text-xs text-gray-500 pt-2">Generated: {format(new Date(), 'dd MMM yyyy, hh:mm a')}</p>
            
            <div className="mt-6 pt-6 border-t border-gray-200 text-xs text-gray-500 text-center space-y-1">
              {!bill.isQuotation && <p>All items must be returned in their original condition. Damages or losses will be charged accordingly.</p>}
              {!bill.isQuotation && <p>Thank you for choosing Padma Suppliers, Events & Decorations for your event!</p>}
            </div>
          </div>
            </td>
          </tr>
        </tbody>
        
        {/* Spacer for Fixed Footer */}
        <tfoot>
          <tr>
            <td className="h-24 print:px-8"></td>
          </tr>
        </tfoot>
      </table>

      {/* Fixed Footer at Absolute Bottom of Page */}
      <div className="fixed bottom-0 left-0 right-0 w-full max-w-[210mm] mx-auto bg-white print:px-8 print:pb-8">
        <div className="pt-4 border-t border-gray-300 text-xs text-gray-500 text-center space-y-1">
          <p>{biz.address || 'Ganugapalem, Ongole-523001'}</p>
          {(biz.phone || biz.landline) && (
            <p>
              {biz.phone && <span>Ph: {renderClickablePhones(biz.phone)}</span>}
              {biz.phone && biz.landline && <span> | </span>}
              {biz.landline && <span>Landline: {renderClickablePhones(biz.landline)}</span>}
            </p>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
