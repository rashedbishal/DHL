<?php

namespace App\Support;

use App\Models\Inquiry\Contact;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Spreadsheet;

class EnquirySpreadsheet
{
    /**
     * @param  iterable<int, Contact>  $enquiries
     */
    public static function build(iterable $enquiries): Spreadsheet
    {
        $spreadsheet = new Spreadsheet;
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Enquiries');

        foreach (['#', 'Name', 'Email', 'Phone', 'Message', 'Submitted At'] as $column => $header) {
            $cell = chr(65 + $column).'1';
            $sheet->setCellValue($cell, $header);
            $sheet->getStyle($cell)->getFont()->setBold(true);
        }

        $row = 1;

        foreach ($enquiries as $enquiry) {
            $row++;
            $sheet->setCellValue("A{$row}", $row - 1);

            // Visitors type these, so they are always written as text: a value
            // starting with "=" must never become a formula.
            foreach (['B' => 'name', 'C' => 'email', 'D' => 'phone', 'E' => 'message'] as $column => $field) {
                $sheet->setCellValueExplicit($column.$row, (string) $enquiry->getAttribute($field), DataType::TYPE_STRING);
            }

            $sheet->setCellValue("F{$row}", $enquiry->created_at?->format('d M Y, h:i A'));
        }

        foreach (range('A', 'F') as $column) {
            $sheet->getColumnDimension($column)->setAutoSize(true);
        }

        return $spreadsheet;
    }
}
