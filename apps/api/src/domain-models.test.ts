import { describe, expect, it } from "vitest";
import { Types } from "mongoose";
import { WaterQualitySample } from "./models/water-quality-sample.js";
import { MeterReading } from "./models/meter-reading.js";

const organization=new Types.ObjectId(),asset=new Types.ObjectId(),actor=new Types.ObjectId();
describe("WaterWise water-quality sample schema",()=>{
 it("requires tenant, asset, sample identity and collection metadata",()=>{
  const sample=new WaterQualitySample({organization,asset,sampleNumber:"WQ-001",sampledAt:new Date(),sourceType:"treated_water",collectionPoint:"Plant outlet",collectedBy:actor});
  expect(sample.validateSync()).toBeUndefined();
 });
 it("rejects pH values outside the physical scale",()=>{
  const sample=new WaterQualitySample({organization,asset,sampleNumber:"WQ-002",sampledAt:new Date(),sourceType:"raw_water",collectionPoint:"Intake",collectedBy:actor,ph:15});
  expect(sample.validateSync()?.errors.ph).toBeDefined();
 });
});
describe("WaterWise meter reading schema",()=>{
 it("accepts a non-negative cumulative meter value",()=>{
  const reading=new MeterReading({organization,meter:asset,readAt:new Date(),readingM3:125.75,recordedBy:actor});
  expect(reading.validateSync()).toBeUndefined();
 });
 it("rejects negative register values",()=>{
  const reading=new MeterReading({organization,meter:asset,readAt:new Date(),readingM3:-1,recordedBy:actor});
  expect(reading.validateSync()?.errors.readingM3).toBeDefined();
 });
});
