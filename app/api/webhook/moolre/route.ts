import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongoose";
import User from "@/lib/models/User";
import Transaction from "@/lib/models/Transaction";
import { MoolreWebhookPayload } from "@/lib/moolre";
import AgentStore from "@/lib/models/AgentStore";
import StoreBundle from "@/lib/models/StoreBundle";
import SystemLog from "@/lib/models/SystemLog"; 

import Setting from "@/lib/models/Setting";
import Order from "@/lib/models/Order";
import Bundle from "@/lib/models/Bundle";

import { handleADHGroup, handleDakazina } from "@/lib/ApiProviders";
/**
 * 
 * Moolre Payment Webhook Handler
 * Endpoint: POST /api/webhook/moolre
 * Docs: https://docs.moolre.com/ai/payment-webhook.html
 */
export async function POST(req: NextRequest) {
  try {
    const payload: MoolreWebhookPayload = await req.json().catch(() => null);

    console.log("🔔 Received Moolre Payment Webhook:", JSON.stringify(payload, null, 2));


    if (!payload || typeof payload.status === "undefined" || !payload.data) {
      return NextResponse.json(
        { status: 0, message: "Invalid or empty webhook payload" },
        { status: 400 }
      );
    }

    const { status, code, data } = payload;
    console.log("Payload data ", payload)

    // External Reference from Moolre webhook data
    const reference = data?.externalref;

    if (!reference) {
      console.warn("⚠️ Moolre Webhook received without externalref in data.");
      return NextResponse.json(
        { status: 0, message: "Missing transaction externalref" },
        { status: 400 }
      );
    }

    await dbConnect();

    // According to Moolre API spec:
    // status === 1 (or "1") AND txstatus === 1 (or "1") represents a successful transaction
    const isOverallSuccess = status === 1 || status === "1";
    const isTxSuccess = data.txstatus === 1 || data.txstatus === "1";
    const isSuccess = isOverallSuccess && isTxSuccess;

    console.log(
      `Processing Moolre callback for externalref [${reference}]. Overall status: ${status}, txstatus: ${data.txstatus}, isSuccess: ${isSuccess}`
    );
   const rawAmount = data.value ?? data.amount;
      const topupAmount = Number(rawAmount);

    // Process Wallet Topups (reference starts with "topup_" or "wallet_")
    if (reference.startsWith("topup_") || reference.startsWith("wallet_")) {
      const parts = reference.split("_");
      // Extract userId (supports both "topup_USERID" and "topup_TIMESTAMP_USERID")
      const userId = parts.length >= 2 ? parts[parts.length - 1] : null;

   

      if (userId && isSuccess && topupAmount > 0) {
        // Idempotency check: ensure this reference hasn't already been credited in Transaction model
        const existingTransaction = await Transaction.findOne({ reference });
        if (existingTransaction) {
          console.log(`ℹ️ Wallet top-up reference [${reference}] already processed in Transaction model.`);
          return NextResponse.json({
            status: 1,
            code: code || "P01",
            message: "Wallet topup reference already processed",
          });
        }

        // Perform ATOMIC increment on User walletBalance
        const updatedUser = await User.findByIdAndUpdate(
          userId,
          { $inc: { walletBalance: topupAmount } },
          { returnDocument: 'after' }
        );

        if (updatedUser) {
          // Record top-up in Transaction model
          await Transaction.create({
            user: userId,
            reference: reference,
            amount: topupAmount,
            type: "topup",
            paymentMethod: "moolre",
            status: "success",
            description: `Wallet top-up via Moolre (payer: ${data.payer || "N/A"})`,
            metadata: {
              payer: data.payer,
              moolreTxId: data.transactionid,
              accountnumber: data.accountnumber,
              ts: data.ts,
            },
          });

          console.log(
            `💰 Wallet topup processed atomically into Transaction model for User [${userId}]: +₵${topupAmount}. New balance: ₵${updatedUser.walletBalance}`
          );

          return NextResponse.json({
            status: 1,
            code: code || "P01",
            message: "Wallet topup processed successfully",
            newBalance: updatedUser.walletBalance,
          });
        } else {
          console.warn(`⚠️ User [${userId}] not found during Moolre wallet topup webhook processing.`);
        }
      }
    }

    console.log(`ℹ️ Moolre Webhook received for externalref [${reference}], logged without error.`);


 if(  reference.startsWith("agent_")) { 

 const  agentRef = reference.replace("agent_","")

const [date, bundleId,agentId,phoneNumber]  = agentRef.split("_")

console.log(
  "bundle id", bundleId,
  "Agent Id", agentId,
  "phone", phoneNumber

)


     
    

      if (!bundleId || !agentId || !phoneNumber) {
        throw new Error("Missing required agent_store metadata fields: bundleId, agentId, phoneNumber");
      }

      const storeBundle = await StoreBundle.findOne({ bundle: bundleId, agent: agentId });
      if (!storeBundle) {
        throw new Error(`StoreBundle not found for bundle: ${bundleId}, agent: ${agentId}`);
      }

      const bundle = await Bundle.findById(bundleId);
      if (!bundle || !bundle.isActive) {
        throw new Error(`Original bundle not active or not found: ${bundleId}`);
      }

      const agent = await User.findById(agentId);
      if (!agent) {
        throw new Error(`Agent not found: ${agentId}`);
      }

      const customPrice = storeBundle.customPrice;
      const basePrice = storeBundle.basePrice;
      const profit =  customPrice - basePrice;
      const network = bundle.network;
      const paidAmount = topupAmount;

      if (topupAmount < customPrice) {
        console.log(`Moolre Webhook: Invalid amount for reference ${reference}. Paid amount ${paidAmount} is less than custom price ${customPrice}`);
        await SystemLog.create({
          level: "error",
          category: "webhook",
          message: `Moolre Webhook: Invalid amount for reference ${reference}. Paid amount ${paidAmount} is less than custom price ${customPrice}`,
          meta: { reference, topupAmount, customPrice },
        });
        return NextResponse.json({ message: "Invalid amount" }, { status: 400 });
      }

      

      

      // Create transaction log for the agent
      await Transaction.create({
        user: agentId as any,
        type: "purchase", 
        amount: customPrice,
        reference: reference,
        description: `Store sale deduction: ${network} ${bundle.name} for ${phoneNumber} (Webhook)`,
        status: "success",
      });

      // Create initial order record
      const order = await Order.create({
        user: agentId as any,
        transaction_id: "store_" + reference,
        network: network,  
        bundleName: parseFloat(bundle.name.trim()).toString(),
        price: customPrice,
        phoneNumber: phoneNumber,
        status: "processing",
      });

      console.log("Moolre Webhook: Created agent store order:", (order as any)._id);

      // Update agent store stats
      await AgentStore.findOneAndUpdate(
        { user: agentId },
        { $inc: { totalProfit: profit, totalSalesCount: 1 } },
        { returnDocument: 'after' }
      );

      // Call external provider to send data bundle
      const DAKAZINA_API_KEY = process.env.DAKAZI_API_KEY!;
      const ADH_GROUP_API_KEY = process.env.ADH_GROUP_API_KEY!;
   

      const providerDoc = await Setting.findOne({ key: "provider" });
      const provider = providerDoc?.value || "adhGroup";

      const providerData = {
        network,
        bundleName: parseFloat(bundle.name.trim()),
        price: customPrice,
        phoneNumber,
        reference,
      };

      let providerResponse;
      if (provider === "dakazina" && DAKAZINA_API_KEY) {
        providerResponse = await handleDakazina(order, providerData, DAKAZINA_API_KEY);
      } else if (provider === "adhGroup" && DAKAZINA_API_KEY) {
        providerResponse = await handleADHGroup(order, providerData, ADH_GROUP_API_KEY);
      }
     

      return NextResponse.json({ message: "Agent store order created successfully", orderId: (order as any)._id }, { status: 201 });
    }
    return NextResponse.json({
      status: 1,
      code: code || "P01",
      message: "Webhook received and logged successfully",
      externalref: reference,
    });
  } catch (error: any) {
    console.error("❌ Error processing Moolre Webhook:", error);
    return NextResponse.json(
      { status: 0, message: "Internal server error processing webhook", details: error.message },
      { status: 500 }
    );
  }
}
